<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Employee\StoreEmployeeRequest;
use App\Http\Requests\Employee\UpdateEmployeeRequest;
use App\Http\Resources\EmployeeResource;
use App\Models\Employee;
use App\Models\User;
use App\Services\SubscriptionService;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EmployeeController extends Controller
{
    use HandlesApiQuery;

    public function __construct(protected SubscriptionService $subscriptions) {}

    public function index(Request $request)
    {
        if (! $request->user()->can('employees.view')) {
            return ApiResponse::forbidden();
        }

        $query = Employee::with(['branch', 'department', 'designation', 'reportingManager']);

        $this->applyApiQuery(
            $query, $request,
            searchable: ['first_name', 'last_name', 'employee_code', 'email', 'mobile'],
            filterable: ['status', 'branch_id', 'department_id', 'designation_id', 'employment_type'],
            sortable:   ['first_name', 'employee_code', 'joining_date', 'created_at'],
        );

        return ApiResponse::success(
            EmployeeResource::collection($query->paginate($this->perPage($request))),
            'Employees retrieved.'
        );
    }

    /** Preview the next auto-generated employee code (for the create form). */
    public function nextCode(Request $request)
    {
        if (! $request->user()->can('employees.create')) {
            return ApiResponse::forbidden();
        }
        return ApiResponse::success(['employee_code' => Employee::generateCode($request->user()->company)]);
    }

    public function store(StoreEmployeeRequest $request)
    {
        $company = $request->user()->company;

        // Subscription + employee-limit enforcement.
        if (! $this->subscriptions->canAddEmployee($company)) {
            $limit = $company->activeSubscription?->plan?->employee_limit;
            return ApiResponse::error(
                "Employee limit reached for your plan ({$limit}). Upgrade to add more employees.",
                422,
                ['employee_limit' => $limit]
            );
        }

        $data = $request->validated();
        $createLogin = (bool) ($data['create_login'] ?? false);
        unset($data['create_login']);

        // Auto-generate the employee code (e.g. ACM-001) when not provided.
        if (empty($data['employee_code'])) {
            $data['employee_code'] = Employee::generateCode($company);
        }

        $credentials = null;

        $employee = DB::transaction(function () use ($data, $company, $createLogin, &$credentials) {
            $employee = Employee::create($data);

            // Optionally provision a portal login (employee role) with a password.
            if ($createLogin && ($employee->email || $employee->mobile)) {
                $user = User::create([
                    'company_id' => $company->id,
                    'name'       => $employee->full_name,
                    'email'      => $employee->email,
                    'mobile'     => $employee->mobile,
                    'role'       => 'employee',
                    'is_active'  => true,
                ]);
                $user->syncRoles(['employee']);
                $employee->update(['user_id' => $user->id]);

                $credentials = $this->provisionLogin($user, $company);
            }

            return $employee;
        });

        $payload = ['employee' => new EmployeeResource($employee->load(['branch', 'department', 'designation']))];
        if ($credentials) {
            // Shown ONCE so the admin can copy/share it; also emailed if SMTP is configured.
            $payload['portal_credentials'] = $credentials;
        }

        return ApiResponse::created($payload, 'Employee created.');
    }

    /** Generate + email portal credentials for a user. Returns the one-time payload. */
    protected function provisionLogin(User $user, $company): array
    {
        $password = \Illuminate\Support\Str::password(10, true, true, false);
        $user->forceFill(['password' => \Illuminate\Support\Facades\Hash::make($password)])->save();

        $emailed = app(\App\Services\CompanyMailService::class)->sendCredentials($user, $password);

        return [
            'company_code' => $company->company_code,
            'identifier'   => $user->email ?: $user->mobile,
            'password'     => $password,
            'login_url'    => rtrim(env('FRONTEND_URL', 'http://localhost:3000'), '/') . '/admin/login',
            'emailed'      => $emailed,
        ];
    }

    /** (Re)issue portal login credentials for an existing employee. */
    public function issuePortalLogin(Request $request, Employee $employee)
    {
        if (! $request->user()->can('employees.update')) {
            return ApiResponse::forbidden();
        }
        if (! $employee->email && ! $employee->mobile) {
            return ApiResponse::error('Employee needs an email or mobile to create a login.', 422);
        }

        $user = $employee->user;
        if (! $user) {
            $user = User::create([
                'company_id' => $employee->company_id,
                'name'       => $employee->full_name,
                'email'      => $employee->email,
                'mobile'     => $employee->mobile,
                'role'       => 'employee',
                'is_active'  => true,
            ]);
            $user->syncRoles(['employee']);
            $employee->update(['user_id' => $user->id]);
        }

        $credentials = $this->provisionLogin($user, $employee->company);

        return ApiResponse::success(
            ['portal_credentials' => $credentials],
            $credentials['emailed'] ? 'Login created and emailed to the employee.' : 'Login created. Share these credentials securely.'
        );
    }

    public function show(Request $request, Employee $employee)
    {
        if (! $request->user()->can('employees.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(
            new EmployeeResource($employee->load(['branch', 'department', 'designation', 'reportingManager', 'salaryStructure', 'documents']))
        );
    }

    public function update(UpdateEmployeeRequest $request, Employee $employee)
    {
        $employee->update($request->validated());

        return ApiResponse::success(
            new EmployeeResource($employee->fresh()->load(['branch', 'department', 'designation'])),
            'Employee updated.'
        );
    }

    public function destroy(Request $request, Employee $employee)
    {
        if (! $request->user()->can('employees.delete')) {
            return ApiResponse::forbidden();
        }

        $employee->delete();

        return ApiResponse::success(null, 'Employee deleted.');
    }

    /** HR/Admin upload an employee's profile photo. */
    public function uploadPhoto(Request $request, Employee $employee)
    {
        if (! $request->user()->can('employees.update')) {
            return ApiResponse::forbidden();
        }
        $request->validate(['photo' => ['required', 'image', 'max:3072']]);

        if ($employee->photo) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($employee->photo);
        }
        $path = $request->file('photo')->store("employees/{$employee->company_id}/photos", 'public');
        $employee->update(['photo' => $path]);

        return ApiResponse::success([
            'photo'     => $path,
            'photo_url' => \Illuminate\Support\Facades\Storage::disk('public')->url($path),
        ], 'Photo updated.');
    }
}
