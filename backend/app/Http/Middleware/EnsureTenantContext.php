<?php

namespace App\Http\Middleware;

use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Binds the current company (tenant) into TenantContext after authentication
 * so the CompanyScope global scope filters every query automatically.
 * Super admins get an unscoped context.
 */
class EnsureTenantContext
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user) {
            if ($user->role === 'super_admin') {
                TenantContext::markSuperAdmin();
                TenantContext::set(null);
            } else {
                TenantContext::set($user->company_id);
            }
        }

        return $next($request);
    }
}
