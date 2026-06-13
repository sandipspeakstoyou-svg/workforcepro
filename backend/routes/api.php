<?php

use App\Http\Controllers\Api\AuthController;
use App\Support\ApiResponse;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 Routes
|--------------------------------------------------------------------------
| Envelope: { success, message, data, meta?, errors? }
| Auth: Sanctum bearer tokens. Tenant scoping via 'tenant' middleware.
| Subscription gate via 'subscribed'. Feature gates via 'feature:<key>'.
*/

Route::prefix('v1')->group(function () {

    Route::get('/health', fn () => ApiResponse::success(['status' => 'ok', 'time' => now()->toIso8601String()]));

    // Public website CMS content (logo, contact, whatsapp, footer, privacy, terms).
    Route::get('/site', fn () => ApiResponse::success(\App\Models\SiteSetting::current()->toPublicArray()));

    // Public website enquiry capture (no auth) → platform-level (Super Admin CRM).
    Route::post('/enquiries', [\App\Http\Controllers\Api\PublicEnquiryController::class, 'store'])->middleware('throttle:20,1');

    // ---- Public auth (no token, no subscription) ------------------------
    Route::prefix('auth')->group(function () {
        Route::post('register', [AuthController::class, 'register'])->middleware('throttle:10,1');
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');
        Route::post('request-otp', [AuthController::class, 'requestOtp'])->middleware('throttle:10,1');
        Route::post('verify-otp', [AuthController::class, 'verifyOtp'])->middleware('throttle:10,1');
        Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:10,1');
    });

    // ---- Authenticated, but NOT requiring active subscription -----------
    // (login session basics, plans, billing, payments, subscription status)
    Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::post('auth/logout', [AuthController::class, 'logout']);

        // Self-service profile editing (all employees, any role).
        Route::get('profile', [\App\Http\Controllers\Api\ProfileController::class, 'show']);
        Route::put('profile', [\App\Http\Controllers\Api\ProfileController::class, 'update']);
        Route::post('profile/photo', [\App\Http\Controllers\Api\ProfileController::class, 'uploadPhoto']);

        // Plans / billing / payments / subscription status are loaded here so they
        // remain reachable when the subscription is inactive.
        require __DIR__ . '/api_billing.php';
    });

    // ---- Authenticated AND requiring active subscription ----------------
    Route::middleware(['auth:sanctum', 'tenant', 'subscribed'])->group(function () {
        require __DIR__ . '/api_modules.php';
    });

    // ---- Super admin platform routes ------------------------------------
    Route::middleware(['auth:sanctum', 'tenant', 'role:super_admin'])->prefix('admin')->group(function () {
        require __DIR__ . '/api_superadmin.php';
    });
});
