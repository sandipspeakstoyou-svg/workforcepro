<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Company;
use App\Models\User;
use App\Services\CompanyRegistrationService;
use App\Services\OtpService;
use App\Support\ApiResponse;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use RuntimeException;

class AuthController extends Controller
{
    public function __construct(
        protected OtpService $otp,
        protected CompanyRegistrationService $registration,
    ) {}

    /** Step 1: request an OTP using Company Code + (email or mobile). */
    public function requestOtp(Request $request)
    {
        $data = $request->validate([
            'company_code' => ['required', 'string'],
            'identifier'   => ['required', 'string'], // email or mobile
            'purpose'      => ['nullable', Rule::in(['login', 'password_reset'])],
        ]);

        $platformCode = env('SUPER_ADMIN_COMPANY_CODE', 'PLATFORM');

        if (strcasecmp($data['company_code'], $platformCode) === 0) {
            // Super admin (no tenant) login.
            $user = User::whereNull('company_id')
                ->where('role', 'super_admin')
                ->where(function ($q) use ($data) {
                    $q->where('email', $data['identifier'])->orWhere('mobile', $data['identifier']);
                })
                ->first();
        } else {
            $company = Company::where('company_code', $data['company_code'])->first();
            if (! $company) {
                return ApiResponse::notFound('Invalid Company ID.');
            }
            $user = $this->resolveUser($company->id, $data['identifier']);
        }

        if (! $user) {
            return ApiResponse::notFound('No account found for this Company ID and email/mobile.');
        }
        if (! $user->is_active) {
            return ApiResponse::forbidden('Your account is inactive. Contact your administrator.');
        }

        try {
            $result = $this->otp->issue($user, $data['identifier'], $data['purpose'] ?? 'login');
        } catch (RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 429);
        }

        return ApiResponse::success($result, 'OTP sent successfully.');
    }

    /** Step 2: verify OTP → issue Sanctum token. */
    public function verifyOtp(Request $request)
    {
        $data = $request->validate([
            'identifier' => ['required', 'string'],
            'code'       => ['required', 'string'],
            'purpose'    => ['nullable', Rule::in(['login', 'password_reset'])],
            'device_name' => ['nullable', 'string'],
        ]);

        try {
            $user = $this->otp->verify($data['identifier'], $data['code'], $data['purpose'] ?? 'login');
        } catch (RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        $user->forceFill(['last_login_at' => now()])->save();

        $token = $user->createToken($data['device_name'] ?? 'api')->plainTextToken;

        TenantContext::set($user->company_id);

        // Monthly auto leave credit (idempotent — once per month).
        if ($user->employee) {
            app(\App\Services\LeaveAccrualService::class)->accrue($user->employee);
        }

        return ApiResponse::success([
            'token'           => $token,
            'token_type'      => 'Bearer',
            'user'            => $this->userPayload($user),
            'requires_checkin' => $this->requiresCheckin($user),
        ], 'Login successful.');
    }

    /** Password login — for employees who received emailed credentials. */
    public function login(Request $request)
    {
        $data = $request->validate([
            'company_code' => ['required', 'string'],
            'identifier'   => ['required', 'string'],
            'password'     => ['required', 'string'],
            'device_name'  => ['nullable', 'string'],
        ]);

        $company = Company::where('company_code', $data['company_code'])->first();
        if (! $company) {
            return ApiResponse::notFound('Invalid Company ID.');
        }

        $user = $this->resolveUser($company->id, $data['identifier']);
        if (! $user || ! $user->password || ! \Illuminate\Support\Facades\Hash::check($data['password'], $user->password)) {
            return ApiResponse::error('Invalid credentials.', 422);
        }
        if (! $user->is_active) {
            return ApiResponse::forbidden('Your account is inactive. Contact your administrator.');
        }

        $user->forceFill(['last_login_at' => now()])->save();
        $token = $user->createToken($data['device_name'] ?? 'api')->plainTextToken;
        TenantContext::set($user->company_id);

        // Monthly auto leave credit (idempotent — once per month).
        if ($user->employee) {
            app(\App\Services\LeaveAccrualService::class)->accrue($user->employee);
        }

        return ApiResponse::success([
            'token'           => $token,
            'token_type'      => 'Bearer',
            'user'            => $this->userPayload($user),
            'requires_checkin' => $this->requiresCheckin($user),
        ], 'Login successful.');
    }

    /** Self-service company registration. Returns admin + a dev OTP to log in. */
    public function register(Request $request)
    {
        $data = $request->validate([
            'name'              => ['required', 'string', 'max:255'],
            'contact_person'    => ['required', 'string', 'max:255'],
            'mobile'            => ['required', 'string', 'max:20'],
            'email'             => ['required', 'email', 'max:255'],
            'address'           => ['nullable', 'string'],
            'gst_number'        => ['nullable', 'string', 'max:20'],
            'industry'          => ['nullable', 'string', 'max:255'],
            'employee_strength' => ['nullable', 'integer', 'min:1'],
            'latitude'          => ['nullable', 'numeric', 'between:-90,90'],
            'longitude'         => ['nullable', 'numeric', 'between:-180,180'],
            'logo'              => ['nullable', 'image', 'max:3072'],
        ]);

        $result = $this->registration->register($data);
        $company = $result['company'];
        $admin = $result['admin'];

        // Optional company logo uploaded during registration.
        if ($request->hasFile('logo')) {
            $path = $request->file('logo')->store("logos/{$company->id}", 'public');
            $company->update(['logo' => $path]);
        }

        // Issue a login OTP to the new admin straight away.
        $otp = $this->otp->issue($admin, $admin->email ?? $admin->mobile, 'login');

        return ApiResponse::created([
            'company' => [
                'id'           => $company->id,
                'name'         => $company->name,
                'company_code' => $company->company_code,
            ],
            'admin' => [
                'id'     => $admin->id,
                'name'   => $admin->name,
                'email'  => $admin->email,
                'mobile' => $admin->mobile,
            ],
            'login_identifier' => $admin->email ?? $admin->mobile,
            'otp'              => $otp,
        ], 'Company registered. Use the Company ID and OTP to log in.');
    }

    /** Forgot password is OTP based; alias of requestOtp with purpose=password_reset. */
    public function forgotPassword(Request $request)
    {
        $request->merge(['purpose' => 'password_reset']);
        return $this->requestOtp($request);
    }

    public function me(Request $request)
    {
        $user = $request->user();
        return ApiResponse::success([
            'user'             => $this->userPayload($user),
            'requires_checkin' => $this->requiresCheckin($user),
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return ApiResponse::success(null, 'Logged out.');
    }

    // ---- helpers ---------------------------------------------------------

    protected function resolveUser(int $companyId, string $identifier): ?User
    {
        return User::where('company_id', $companyId)
            ->where(function ($q) use ($identifier) {
                $q->where('email', $identifier)->orWhere('mobile', $identifier);
            })
            ->first();
    }

    protected function userPayload(User $user): array
    {
        $user->loadMissing('company.activeSubscription.plan', 'employee');
        $subscription = $user->company?->activeSubscription;

        return [
            'id'      => $user->id,
            'name'    => $user->name,
            'email'   => $user->email,
            'mobile'  => $user->mobile,
            'role'    => $user->role,
            'company' => $user->company ? [
                'id'           => $user->company->id,
                'name'         => $user->company->name,
                'company_code' => $user->company->company_code,
                'currency'     => $user->company->currency,
                'timezone'     => $user->company->timezone,
            ] : null,
            'employee_id'  => $user->employee?->id,
            'subscription' => $subscription ? [
                'status'        => $subscription->status,
                'billing_cycle' => $subscription->billing_cycle,
                'plan'          => $subscription->plan?->name,
                'ends_at'       => $subscription->ends_at?->toIso8601String(),
                'is_active'     => $subscription->isActive(),
                'features'      => $this->planFeatures($subscription),
            ] : null,
            'permissions'  => $user->getAllPermissions()->pluck('name'),
        ];
    }

    protected function planFeatures($subscription): array
    {
        $plan = $subscription?->plan;
        if (! $plan) {
            return [];
        }
        $features = [];
        foreach (\App\Models\Plan::FEATURES as $key => $column) {
            $features[$key] = (bool) $plan->{$column};
        }
        return $features;
    }

    protected function requiresCheckin(User $user): bool
    {
        if (in_array($user->role, ['super_admin', 'company_admin', 'hr_manager', 'accounts', 'marketing'], true)) {
            return false;
        }
        $employee = $user->employee;
        if (! $employee) {
            return false;
        }
        $tz = $user->company->timezone ?? 'Asia/Kolkata';
        return ! Attendance::where('employee_id', $employee->id)
            ->whereDate('date', now($tz)->toDateString())
            ->whereNotNull('check_in_at')
            ->exists();
    }
}
