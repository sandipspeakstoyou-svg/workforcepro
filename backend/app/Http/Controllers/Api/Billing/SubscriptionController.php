<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    public function current(Request $request)
    {
        $company = $request->user()->company;
        $sub = $company?->activeSubscription()->with('plan')->first();
        return ApiResponse::success($sub);
    }

    public function status(Request $request)
    {
        $company = $request->user()->company;
        $sub = $company?->activeSubscription()->with('plan')->first();

        $features = [];
        if ($sub?->plan) {
            foreach (Plan::FEATURES as $key => $column) {
                $features[$key] = (bool) $sub->plan->{$column};
            }
        }

        return ApiResponse::success([
            'is_active'     => (bool) $sub?->isActive(),
            'status'        => $sub?->status ?? 'none',
            'billing_cycle' => $sub?->billing_cycle,
            'plan'          => $sub?->plan?->name,
            'starts_at'     => $sub?->starts_at?->toIso8601String(),
            'ends_at'       => $sub?->ends_at?->toIso8601String(),
            'days_left'     => $sub?->ends_at ? max(0, (int) ceil(now()->floatDiffInDays($sub->ends_at, false))) : null,
            'limits'        => $sub?->plan ? [
                'employee_limit' => $sub->plan->employee_limit,
                'branch_limit'   => $sub->plan->branch_limit,
                'storage_limit_mb' => $sub->plan->storage_limit_mb,
            ] : null,
            'features'      => $features,
        ]);
    }
}
