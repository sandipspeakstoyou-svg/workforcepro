<?php

namespace App\Http\Controllers\Api\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PlanController extends Controller
{
    public function index()
    {
        return ApiResponse::success(Plan::orderBy('sort_order')->get(), 'Plans.');
    }

    public function store(Request $request)
    {
        $data = $this->validateData($request);
        $data['slug'] = Str::slug($data['name']) . '-' . Str::lower(Str::random(4));
        $plan = Plan::create($data);
        return ApiResponse::created($plan, 'Plan created.');
    }

    public function show(Plan $plan)
    {
        return ApiResponse::success($plan);
    }

    public function update(Request $request, Plan $plan)
    {
        $plan->update($this->validateData($request, $plan->id));
        return ApiResponse::success($plan, 'Plan updated.');
    }

    public function destroy(Plan $plan)
    {
        $plan->delete();
        return ApiResponse::success(null, 'Plan deleted.');
    }

    protected function validateData(Request $request, ?int $id = null): array
    {
        return $request->validate([
            'name'             => ['required', 'string', 'max:255'],
            'description'      => ['nullable', 'string'],
            'monthly_price'    => ['required', 'numeric', 'min:0'],
            'yearly_price'     => ['required', 'numeric', 'min:0'],
            'employee_limit'   => ['required', 'integer', 'min:1'],
            'branch_limit'     => ['required', 'integer', 'min:1'],
            'storage_limit_mb' => ['required', 'integer', 'min:1'],
            'payroll_enabled'              => ['boolean'],
            'attendance_enabled'           => ['boolean'],
            'leave_enabled'                => ['boolean'],
            'pf_enabled'                   => ['boolean'],
            'esic_enabled'                 => ['boolean'],
            'pt_enabled'                   => ['boolean'],
            'project_management_enabled'   => ['boolean'],
            'daily_updates_enabled'        => ['boolean'],
            'productivity_tracking_enabled' => ['boolean'],
            'trial_days'       => ['nullable', 'integer', 'min:0'],
            'is_active'        => ['boolean'],
            'sort_order'       => ['nullable', 'integer'],
        ]);
    }
}
