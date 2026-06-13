<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Blocks HRMS features when the company has no active subscription.
 * Super admins bypass. The whitelist (login, plans, billing, payments,
 * subscription status) is enforced by simply NOT applying this middleware
 * to those routes.
 */
class EnsureActiveSubscription
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return ApiResponse::unauthorized();
        }

        if ($user->role === 'super_admin') {
            return $next($request);
        }

        $company = $user->company;

        if (! $company || ! $company->hasActiveSubscription()) {
            return ApiResponse::error(
                'Your subscription is inactive. Please choose a plan and complete payment to continue.',
                402, // Payment Required
                ['subscription_required' => true]
            );
        }

        return $next($request);
    }
}
