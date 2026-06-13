<?php

use App\Http\Controllers\Api\DailyUpdateController;
use App\Http\Controllers\Api\ProductivityController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\TaskCommentController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

/*
| Projects, Tasks & Daily Updates module routes.
| Registered WITHOUT a group wrapper — the parent group (feature:projects)
| already applies auth / tenant / subscribed middleware.
*/

// ---- Projects -----------------------------------------------------------
Route::apiResource('projects', ProjectController::class);

// ---- Tasks --------------------------------------------------------------
Route::get('tasks/{task}/timeline', [TaskController::class, 'timeline']);
Route::post('tasks/{task}/reassign', [TaskController::class, 'reassign']);
Route::get('tasks/{task}/comments', [TaskCommentController::class, 'index']);
Route::post('tasks/{task}/comments', [TaskCommentController::class, 'store']);
Route::apiResource('tasks', TaskController::class);

// ---- Daily Updates ------------------------------------------------------
Route::get('daily-updates/mine', [DailyUpdateController::class, 'mine']);
Route::get('daily-updates', [DailyUpdateController::class, 'index']);
Route::post('daily-updates', [DailyUpdateController::class, 'store']);
Route::post('daily-updates/{dailyUpdate}/coordinator-review', [DailyUpdateController::class, 'coordinatorReview']);
Route::post('daily-updates/{dailyUpdate}/manager-approve', [DailyUpdateController::class, 'managerApprove']);

// ---- Productivity -------------------------------------------------------
Route::get('productivity/employee', [ProductivityController::class, 'employee']);
Route::get('productivity/team', [ProductivityController::class, 'team']);
