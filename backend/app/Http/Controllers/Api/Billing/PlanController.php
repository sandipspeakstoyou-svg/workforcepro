<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Support\ApiResponse;

class PlanController extends Controller
{
    public function index()
    {
        $plans = Plan::where('is_active', true)->orderBy('sort_order')->orderBy('monthly_price')->get();
        return ApiResponse::success($plans, 'Plans retrieved.');
    }

    public function show(Plan $plan)
    {
        return ApiResponse::success($plan);
    }
}
