<?php

use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\IdCardController;
use Illuminate\Support\Facades\Route;

/*
| Company profile, integrations (SMTP / Firebase) and ID-card module.
| Required inside the subscribed group by api_modules.php.
*/

// Company profile + logo
Route::get('company', [CompanyController::class, 'profile']);
Route::put('company', [CompanyController::class, 'updateProfile']);
Route::post('company/logo', [CompanyController::class, 'uploadLogo']);

// SMTP (per-company mail → receive leads in email)
Route::get('settings/mail', [CompanyController::class, 'mailSettings']);
Route::put('settings/mail', [CompanyController::class, 'updateMailSettings']);
Route::post('settings/mail/test', [CompanyController::class, 'testMail']);

// Firebase (per-company push notifications)
Route::get('settings/push', [CompanyController::class, 'pushSettings']);
Route::put('settings/push', [CompanyController::class, 'updatePushSettings']);
Route::post('settings/push/test', [CompanyController::class, 'testPush']);

// ID card template (editable)
Route::get('settings/id-card-template', [CompanyController::class, 'idCardTemplate']);
Route::put('settings/id-card-template', [CompanyController::class, 'updateIdCardTemplate']);

// Digital ID cards (QR, printable PDF, portrait/landscape)
Route::get('id-cards/{employee}', [IdCardController::class, 'show']);
Route::get('id-cards/{employee}/pdf', [IdCardController::class, 'pdf']);
