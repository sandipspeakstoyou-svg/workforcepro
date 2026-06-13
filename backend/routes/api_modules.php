<?php

use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\MeetingController;
use Illuminate\Support\Facades\Route;

/*
| HRMS module routes — require an ACTIVE subscription (applied by parent group).
| Feature-gated routes additionally use ->middleware('feature:<key>').
| The post-login check-in gate ('checked_in') is applied to employee-facing
| feature groups (leave, projects/tasks/daily-updates) but NOT to attendance
| self-service (which is how an employee checks in) nor to admin-only routes.
| Admins/super-admins and users without an employee profile bypass the gate.
*/

// ---- Dashboard widgets (celebrations, WFH/WFO board, my attendance) ------
Route::get('dashboard/celebrations', [DashboardController::class, 'celebrations']);
Route::get('dashboard/attendance-board', [DashboardController::class, 'attendanceBoard']);
Route::get('dashboard/my-attendance', [DashboardController::class, 'myAttendance']);

// ---- Field-staff live location trail (5-min GPS pings, not check-in gated) ----
Route::prefix('location')->group(function () {
    Route::post('ping', [\App\Http\Controllers\Api\LocationPingController::class, 'store']);
    Route::get('mine', [\App\Http\Controllers\Api\LocationPingController::class, 'mine']);
    Route::get('trail', [\App\Http\Controllers\Api\LocationPingController::class, 'trail']);
    Route::get('live', [\App\Http\Controllers\Api\LocationPingController::class, 'live']);
});

// ---- Team meetings (CRM): HR/Admin add links, everyone can join ----------
Route::get('meetings', [MeetingController::class, 'index']);
Route::post('meetings', [MeetingController::class, 'store']);
Route::put('meetings/{meeting}', [MeetingController::class, 'update']);
Route::delete('meetings/{meeting}', [MeetingController::class, 'destroy']);

// ---- Awards & Recognition (HR/Admin issue; employees see "My Awards") ----
Route::get('awards', [\App\Http\Controllers\Api\AwardController::class, 'index']);
Route::get('awards/mine', [\App\Http\Controllers\Api\AwardController::class, 'mine']);
Route::post('awards', [\App\Http\Controllers\Api\AwardController::class, 'store']);
Route::delete('awards/{award}', [\App\Http\Controllers\Api\AwardController::class, 'destroy']);
Route::get('awards/{award}/certificate', [\App\Http\Controllers\Api\AwardController::class, 'certificate']);

// ---- Holidays: HR/Admin define; everyone sees the calendar ---------------
Route::get('holidays', [\App\Http\Controllers\Api\HolidayController::class, 'index']);
Route::post('holidays', [\App\Http\Controllers\Api\HolidayController::class, 'store']);
Route::put('holidays/{holiday}', [\App\Http\Controllers\Api\HolidayController::class, 'update']);
Route::delete('holidays/{holiday}', [\App\Http\Controllers\Api\HolidayController::class, 'destroy']);

// ---- Project documents / MOMs (HR/Coordinator upload; all roles view) -----
Route::get('projects/{project}/documents', [\App\Http\Controllers\Api\ProjectDocumentController::class, 'index']);
Route::post('projects/{project}/documents', [\App\Http\Controllers\Api\ProjectDocumentController::class, 'store']);
Route::delete('project-documents/{document}', [\App\Http\Controllers\Api\ProjectDocumentController::class, 'destroy']);

// ---- Project payments (admin/hr/accounts/coord/manager view; admin/hr edit) ----
Route::get('finance/projects', [\App\Http\Controllers\Api\ProjectFinanceController::class, 'index']);
Route::get('projects/{project}/payments', [\App\Http\Controllers\Api\ProjectFinanceController::class, 'payments']);
Route::post('projects/{project}/payments', [\App\Http\Controllers\Api\ProjectFinanceController::class, 'storePayment']);
Route::put('project-payments/{payment}', [\App\Http\Controllers\Api\ProjectFinanceController::class, 'updatePayment']);
Route::delete('project-payments/{payment}', [\App\Http\Controllers\Api\ProjectFinanceController::class, 'destroyPayment']);

// ---- Employees (core module) --------------------------------------------
Route::get('employees/next-code', [EmployeeController::class, 'nextCode']);
Route::post('employees/{employee}/photo', [EmployeeController::class, 'uploadPhoto']);
Route::post('employees/{employee}/portal-login', [EmployeeController::class, 'issuePortalLogin']);
Route::apiResource('employees', EmployeeController::class);

// ---- Attendance (feature: attendance) — NOT behind the check-in gate -----
Route::middleware('feature:attendance')->prefix('attendance')->group(function () {
    Route::post('check-in', [AttendanceController::class, 'checkIn']);
    Route::post('check-out', [AttendanceController::class, 'checkOut']);
    Route::get('today', [AttendanceController::class, 'today']);
    Route::get('me', [AttendanceController::class, 'myHistory']);
    Route::post('regularization', [AttendanceController::class, 'requestRegularization']);
    Route::get('/', [AttendanceController::class, 'index']);
    Route::post('manual', [AttendanceController::class, 'storeManual']);
    Route::post('{attendance}/regularization', [AttendanceController::class, 'actOnRegularization']);
});

// ---- Org & statutory settings, announcements, documents (core) ----------
require __DIR__ . '/modules/settings.php';

// ---- Advanced reports (reports.* permissions) ---------------------------
require __DIR__ . '/modules/reports.php';

// ---- CRM: enquiries & leads (crm.* permissions) -------------------------
require __DIR__ . '/modules/crm.php';

// ---- Company profile, integrations (SMTP/Firebase), ID cards ------------
require __DIR__ . '/modules/company.php';

// ---- Leave (feature: leave, check-in gated) -----------------------------
Route::middleware(['feature:leave', 'checked_in'])->group(function () {
    require __DIR__ . '/modules/leave.php';
});

// ---- Payroll (feature: payroll) -----------------------------------------
Route::middleware('feature:payroll')->group(function () {
    require __DIR__ . '/modules/payroll.php';
});

// ---- Projects / Tasks / Daily Updates / Productivity (feature: projects, check-in gated) ----
Route::middleware(['feature:projects', 'checked_in'])->group(function () {
    require __DIR__ . '/modules/projects.php';
});
