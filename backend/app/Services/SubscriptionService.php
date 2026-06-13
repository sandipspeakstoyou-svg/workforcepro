<?php

namespace App\Services;

use App\Models\Company;
use App\Models\Plan;
use App\Models\Subscription;
use Carbon\Carbon;

class SubscriptionService
{
    /** Price for a plan + cycle. */
    public function priceFor(Plan $plan, string $cycle): float
    {
        return match ($cycle) {
            'yearly'  => (float) $plan->yearly_price,
            'monthly' => (float) $plan->monthly_price,
            default   => 0.0,
        };
    }

    public function periodEnd(string $cycle, ?Carbon $start = null): ?Carbon
    {
        $start ??= now();
        return match ($cycle) {
            'yearly'  => $start->copy()->addYear(),
            'monthly' => $start->copy()->addMonth(),
            'trial'   => $start->copy()->addDays(14),
            default   => null,
        };
    }

    /**
     * Activate (or extend) a company's subscription on a plan for a billing cycle.
     * Marks previous active subscriptions as expired and creates a fresh active one.
     */
    public function activate(Company $company, Plan $plan, string $cycle, float $amount): Subscription
    {
        // Expire current active subscriptions.
        Subscription::where('company_id', $company->id)
            ->where('status', 'active')
            ->update(['status' => 'expired']);

        $start = now();

        return Subscription::create([
            'company_id'    => $company->id,
            'plan_id'       => $plan->id,
            'billing_cycle' => $cycle,
            'status'        => 'active',
            'amount'        => $amount,
            'starts_at'     => $start,
            'ends_at'       => $this->periodEnd($cycle, $start),
        ]);
    }

    /** Check whether the company can add another employee under its plan limit. */
    public function canAddEmployee(Company $company): bool
    {
        $sub = $company->activeSubscription;
        $limit = $sub?->plan?->employee_limit;
        if ($limit === null) {
            return false;
        }
        return $company->employees()->count() < $limit;
    }

    public function canAddBranch(Company $company): bool
    {
        $sub = $company->activeSubscription;
        $limit = $sub?->plan?->branch_limit;
        if ($limit === null) {
            return false;
        }
        return $company->branches()->count() < $limit;
    }
}
