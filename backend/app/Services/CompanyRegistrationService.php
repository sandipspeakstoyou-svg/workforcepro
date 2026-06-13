<?php

namespace App\Services;

use App\Models\Company;
use App\Models\Plan;
use App\Models\Shift;
use App\Models\Subscription;
use App\Models\User;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CompanyRegistrationService
{
    /**
     * Register a new company tenant + its first admin user, seed defaults,
     * and start a trial subscription on the default plan (if any).
     */
    public function register(array $data): array
    {
        return DB::transaction(function () use ($data) {
            $company = Company::create([
                'company_code'      => $this->generateCompanyCode($data['name']),
                'name'              => $data['name'],
                'contact_person'    => $data['contact_person'] ?? null,
                'mobile'            => $data['mobile'] ?? null,
                'email'             => $data['email'] ?? null,
                'address'           => $data['address'] ?? null,
                'gst_number'        => $data['gst_number'] ?? null,
                'industry'          => $data['industry'] ?? null,
                'employee_strength' => $data['employee_strength'] ?? null,
                'latitude'          => $data['latitude'] ?? null,
                'longitude'         => $data['longitude'] ?? null,
                'status'            => 'active',
            ]);

            // Bind tenant context so subsequently created records get company_id.
            TenantContext::set($company->id);

            $admin = User::create([
                'company_id' => $company->id,
                'name'       => $data['contact_person'] ?? $data['name'],
                'email'      => $data['email'] ?? null,
                'mobile'     => $data['mobile'] ?? null,
                'role'       => 'company_admin',
                'is_active'  => true,
            ]);

            // Grant the full company-admin permission set (spatie role).
            if (\Spatie\Permission\Models\Role::where('name', 'company_admin')->where('guard_name', 'web')->exists()) {
                $admin->assignRole('company_admin');
            }

            // Default general shift
            Shift::create([
                'company_id' => $company->id,
                'name'       => 'General',
                'is_default' => true,
                'is_active'  => true,
            ]);

            // Start trial on the default (cheapest active) plan if available.
            $subscription = $this->startTrial($company);

            return compact('company', 'admin', 'subscription');
        });
    }

    public function generateCompanyCode(string $name): string
    {
        $prefix = strtoupper(Str::of($name)->replaceMatches('/[^A-Za-z]/', '')->substr(0, 3)->padRight(3, 'X'));

        do {
            $code = $prefix . strtoupper(Str::random(5));
        } while (Company::where('company_code', $code)->exists());

        return $code;
    }

    protected function startTrial(Company $company): ?Subscription
    {
        $plan = Plan::where('is_active', true)->orderBy('monthly_price')->first();
        if (! $plan) {
            return null;
        }

        return Subscription::create([
            'company_id'    => $company->id,
            'plan_id'       => $plan->id,
            'billing_cycle' => 'trial',
            'status'        => 'active',
            'amount'        => 0,
            'starts_at'     => now(),
            'ends_at'       => now()->addDays($plan->trial_days ?: 14),
        ]);
    }
}
