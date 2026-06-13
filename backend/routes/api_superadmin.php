<?php

use App\Http\Controllers\Api\SuperAdmin\CompanyController;
use App\Http\Controllers\Api\SuperAdmin\DashboardController;
use App\Http\Controllers\Api\SuperAdmin\EnquiryController;
use App\Http\Controllers\Api\SuperAdmin\PaymentReportController;
use App\Http\Controllers\Api\SuperAdmin\PlanController;
use App\Http\Controllers\Api\SuperAdmin\SiteSettingController;
use Illuminate\Support\Facades\Route;

/*
| Super Admin platform routes (prefix /api/v1/admin, role:super_admin).
*/

Route::get('dashboard', [DashboardController::class, 'index']);

Route::get('companies', [CompanyController::class, 'index']);
Route::get('companies/{company}', [CompanyController::class, 'show']);
Route::post('companies/{company}/status', [CompanyController::class, 'setStatus']);
Route::post('companies/{company}/subscription', [CompanyController::class, 'assignSubscription']);

Route::apiResource('plans', PlanController::class);

Route::get('payments', [PaymentReportController::class, 'payments']);
Route::get('reports/revenue', [PaymentReportController::class, 'revenue']);
Route::get('reports/subscriptions', [PaymentReportController::class, 'subscriptions']);

// Website CMS (content management)
Route::get('site-settings', [SiteSettingController::class, 'show']);
Route::put('site-settings', [SiteSettingController::class, 'update']);
Route::post('site-settings/logo', [SiteSettingController::class, 'uploadLogo']);
Route::post('site-settings/og-image', [SiteSettingController::class, 'uploadOgImage']);

// Website enquiries (platform-level CRM)
Route::get('enquiries/pipeline', [EnquiryController::class, 'pipeline']);
Route::get('enquiries', [EnquiryController::class, 'index']);
Route::get('enquiries/{enquiry}', [EnquiryController::class, 'show']);
Route::delete('enquiries/{enquiry}', [EnquiryController::class, 'destroy']);
Route::post('enquiries/{enquiry}/convert', [EnquiryController::class, 'convert']);
Route::post('enquiries/{enquiry}/status', [EnquiryController::class, 'updateStatus']);
Route::post('enquiries/{enquiry}/activities', [EnquiryController::class, 'addActivity']);
