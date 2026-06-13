<?php

use App\Http\Controllers\Api\Billing\PaymentController;
use App\Http\Controllers\Api\Billing\PlanController;
use App\Http\Controllers\Api\Billing\SubscriptionController;
use Illuminate\Support\Facades\Route;

/*
| Billing & subscription routes — reachable WITHOUT an active subscription
| so a locked-out company can still view plans and pay.
*/

Route::get('plans', [PlanController::class, 'index']);
Route::get('plans/{plan}', [PlanController::class, 'show']);

Route::get('subscription', [SubscriptionController::class, 'current']);
Route::get('subscription/status', [SubscriptionController::class, 'status']);

Route::prefix('billing')->group(function () {
    Route::get('payments', [PaymentController::class, 'index']);
    Route::post('payments/order', [PaymentController::class, 'createOrder']);   // Razorpay create order
    Route::post('payments/verify', [PaymentController::class, 'verify']);       // signature verify + activate
});
