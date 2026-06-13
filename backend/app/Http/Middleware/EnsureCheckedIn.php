<?php

namespace App\Http\Middleware;

use App\Models\Attendance;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Business rule: after login an employee must CHECK IN before accessing
 * feature modules. Routes that must remain reachable before check-in
 * (auth/me, logout, attendance check-in, profile, announcements) simply
 * do NOT apply this middleware.
 *
 * Only applies to users that are tracked employees. Company/Super admins
 * are exempt (they administer rather than punch attendance).
 */
class EnsureCheckedIn
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // Back-office / administrative roles aren't attendance-gated.
        $exempt = ['super_admin', 'company_admin', 'hr_manager', 'accounts', 'marketing'];
        if (! $user || in_array($user->role, $exempt, true)) {
            return $next($request);
        }

        $employee = $user->employee;
        if (! $employee) {
            return $next($request); // not an attendance-tracked user
        }

        $checkedIn = Attendance::where('employee_id', $employee->id)
            ->whereDate('date', now($user->company->timezone ?? 'Asia/Kolkata')->toDateString())
            ->whereNotNull('check_in_at')
            ->exists();

        if (! $checkedIn) {
            return ApiResponse::error(
                'Please check in to start your day before accessing this feature.',
                423, // Locked
                ['requires_checkin' => true]
            );
        }

        return $next($request);
    }
}
