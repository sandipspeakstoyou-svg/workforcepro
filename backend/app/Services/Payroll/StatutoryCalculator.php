<?php

namespace App\Services\Payroll;

use App\Models\Company;
use App\Models\PtSlab;

/**
 * Computes PF, ESIC and Professional Tax using the company's CONFIGURABLE
 * settings (never hardcoded). All methods take already-resolved monthly wages.
 */
class StatutoryCalculator
{
    /**
     * PF on the PF wage (usually Basic, optionally capped at the wage ceiling).
     * Returns ['employee','employer','eps'].
     */
    public function pf(Company $company, float $basic): array
    {
        $s = $company->pfSetting;
        if (! $s || ! $s->is_active) {
            return ['employee' => 0.0, 'employer' => 0.0, 'eps' => 0.0];
        }

        $pfWage = $basic;
        if ($s->cap_on_ceiling && $s->wage_ceiling > 0) {
            $pfWage = min($basic, (float) $s->wage_ceiling);
        }

        $employee = round($pfWage * ((float) $s->employee_contribution) / 100, 2);
        $employerTotal = round($pfWage * ((float) $s->employer_contribution) / 100, 2);
        $eps = round($pfWage * ((float) $s->eps_percentage) / 100, 2);
        // Employer PF excludes the EPS portion (EPS is carved out of employer share).
        $employer = round(max(0, $employerTotal - $eps), 2);

        return ['employee' => $employee, 'employer' => $employer, 'eps' => $eps];
    }

    /**
     * ESIC applies only when gross is within the eligibility limit.
     * Returns ['employee','employer','applicable'].
     */
    public function esic(Company $company, float $gross): array
    {
        $s = $company->esicSetting;
        if (! $s || ! $s->is_active) {
            return ['employee' => 0.0, 'employer' => 0.0, 'applicable' => false];
        }

        if ($gross > (float) $s->eligibility_limit) {
            return ['employee' => 0.0, 'employer' => 0.0, 'applicable' => false];
        }

        return [
            'employee'   => round($gross * ((float) $s->employee_percentage) / 100, 2),
            'employer'   => round($gross * ((float) $s->employer_percentage) / 100, 2),
            'applicable' => true,
        ];
    }

    /**
     * Professional Tax from the company's state slabs (matched by gross + gender).
     */
    public function professionalTax(Company $company, float $gross, ?string $state, ?string $gender): float
    {
        if (! $state) {
            return 0.0;
        }

        $slab = PtSlab::where('company_id', $company->id)
            ->where('state', $state)
            ->where('is_active', true)
            ->where(function ($q) use ($gender) {
                $q->where('gender', 'all');
                if ($gender) {
                    $q->orWhere('gender', $gender);
                }
            })
            ->where('min_amount', '<=', $gross)
            ->where(function ($q) use ($gross) {
                $q->whereNull('max_amount')->orWhere('max_amount', '>=', $gross);
            })
            ->orderByDesc('min_amount')
            ->first();

        return $slab ? round((float) $slab->tax_amount, 2) : 0.0;
    }
}
