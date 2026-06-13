<?php

use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\BranchController;
use App\Http\Controllers\Api\DepartmentController;
use App\Http\Controllers\Api\DesignationController;
use App\Http\Controllers\Api\EmployeeDocumentController;
use App\Http\Controllers\Api\Settings\EsicSettingController;
use App\Http\Controllers\Api\Settings\PfSettingController;
use App\Http\Controllers\Api\Settings\PtSlabController;
use App\Http\Controllers\Api\ShiftController;
use Illuminate\Support\Facades\Route;

/*
| Org Settings, Statutory Settings, Announcements & Employee Documents.
| The parent group already applies auth / tenant / subscribed middleware.
*/

// ---- Org structure -------------------------------------------------------
Route::apiResource('branches', BranchController::class);
Route::apiResource('departments', DepartmentController::class);
Route::apiResource('designations', DesignationController::class);
Route::apiResource('shifts', ShiftController::class);

// ---- Statutory settings --------------------------------------------------
Route::get('settings/pf', [PfSettingController::class, 'show']);
Route::put('settings/pf', [PfSettingController::class, 'update']);
Route::get('settings/esic', [EsicSettingController::class, 'show']);
Route::put('settings/esic', [EsicSettingController::class, 'update']);
Route::apiResource('settings/pt-slabs', PtSlabController::class)->parameters(['pt-slabs' => 'ptSlab']);

// ---- Announcements -------------------------------------------------------
Route::get('announcements/feed', [AnnouncementController::class, 'feed']);
Route::apiResource('announcements', AnnouncementController::class);

// ---- Employee documents --------------------------------------------------
Route::get('employees/{employee}/documents', [EmployeeDocumentController::class, 'index']);
Route::post('employees/{employee}/documents', [EmployeeDocumentController::class, 'store']);
Route::delete('documents/{document}', [EmployeeDocumentController::class, 'destroy']);
