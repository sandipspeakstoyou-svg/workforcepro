<?php

namespace App\Http\Controllers\Api\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CompanyController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        $query = Company::withCount(['employees', 'users'])
            ->with('activeSubscription.plan');

        $this->applyApiQuery($query, $request,
            searchable: ['name', 'company_code', 'email', 'mobile'],
            filterable: ['status', 'industry'],
            sortable:   ['name', 'created_at'],
        );

        return ApiResponse::success($query->paginate($this->perPage($request)), 'Companies retrieved.');
    }

    public function show(Company $company)
    {
        return ApiResponse::success(
            $company->loadCount(['employees', 'users', 'branches'])
                ->load('activeSubscription.plan', 'subscriptions.plan')
        );
    }

    /** Suspend / activate / deactivate a company. */
    public function setStatus(Request $request, Company $company)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['active', 'suspended', 'inactive'])],
        ]);

        $company->update(['status' => $data['status']]);

        return ApiResponse::success($company, "Company marked {$data['status']}.");
    }

    /**
     * Manually assign / renew a subscription for a company (offline payment).
     * Activates the plan immediately and records a manual payment.
     */
    public function assignSubscription(Request $request, Company $company)
    {
        $data = $request->validate([
            'plan_id'       => ['required', 'exists:plans,id'],
            'billing_cycle' => ['required', Rule::in(['trial', 'monthly', 'yearly'])],
            'amount'        => ['nullable', 'numeric', 'min:0'],
        ]);

        $plan = \App\Models\Plan::findOrFail($data['plan_id']);
        $subscriptions = app(\App\Services\SubscriptionService::class);
        $amount = $data['amount'] ?? $subscriptions->priceFor($plan, $data['billing_cycle']);

        $subscription = $subscriptions->activate($company, $plan, $data['billing_cycle'], (float) $amount);

        // Record a manual payment (so it appears in revenue reports).
        if ($amount > 0) {
            \App\Models\Payment::create([
                'company_id'      => $company->id,
                'subscription_id' => $subscription->id,
                'plan_id'         => $plan->id,
                'gateway'         => 'manual',
                'amount'          => $amount,
                'currency'        => 'INR',
                'billing_cycle'   => $data['billing_cycle'],
                'status'          => 'paid',
                'invoice_number'  => 'MAN-' . now()->format('Ymd') . '-' . $company->id . '-' . $subscription->id,
                'paid_at'         => now(),
                'meta'            => ['assigned_by' => $request->user()->id, 'manual' => true],
            ]);
        }

        return ApiResponse::success(
            $subscription->load('plan'),
            "{$plan->name} ({$data['billing_cycle']}) activated for {$company->name}."
        );
    }
}
