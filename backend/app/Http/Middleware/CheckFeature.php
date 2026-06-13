<?php

namespace App\Http\Middleware;

use App\Models\Plan;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Gates a route by the company's active plan feature flag.
 * Usage: ->middleware('feature:payroll')
 */
class CheckFeature
{
    public function handle(Request $request, Closure $next, string $feature): Response
    {
        $user = $request->user();

        if ($user && $user->role === 'super_admin') {
            return $next($request);
        }

        $column = Plan::FEATURES[$feature] ?? null;
        if (! $column) {
            return $next($request); // unknown feature key → don't block
        }

        $subscription = $user?->company?->activeSubscription;
        $plan = $subscription?->plan;

        if (! $plan || ! $plan->{$column}) {
            return ApiResponse::forbidden(
                "The '{$feature}' module is not included in your current plan. Upgrade to enable it."
            );
        }

        return $next($request);
    }
}
