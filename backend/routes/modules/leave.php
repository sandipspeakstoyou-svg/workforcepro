<?php

use App\Http\Controllers\Api\LeaveController;
use App\Http\Controllers\Api\LeaveTypeController;
use Illuminate\Support\Facades\Route;

/*
| Leave Management module routes.
| No group wrapper / middleware here — the parent (feature:leave) group adds
| auth, tenant scoping and subscription gating.
*/

// ---- Leave types (CRUD) -------------------------------------------------
Route::get('leave/types', [LeaveTypeController::class, 'index']);
Route::post('leave/types', [LeaveTypeController::class, 'store']);
Route::get('leave/types/{leaveType}', [LeaveTypeController::class, 'show']);
Route::put('leave/types/{leaveType}', [LeaveTypeController::class, 'update']);
Route::delete('leave/types/{leaveType}', [LeaveTypeController::class, 'destroy']);

// ---- Leaves -------------------------------------------------------------
Route::get('leave', [LeaveController::class, 'index']);
Route::get('leave/me', [LeaveController::class, 'myLeaves']);
Route::get('leave/balances', [LeaveController::class, 'balances']);
Route::post('leave/apply', [LeaveController::class, 'apply']);
Route::get('leave/calendar', [LeaveController::class, 'calendar']);

Route::post('leave/{leave}/approve', [LeaveController::class, 'approve']);
Route::post('leave/{leave}/reject', [LeaveController::class, 'reject']);
Route::post('leave/{leave}/cancel', [LeaveController::class, 'cancel']);
