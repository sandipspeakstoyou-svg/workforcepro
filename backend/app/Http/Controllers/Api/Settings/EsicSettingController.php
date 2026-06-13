<?php

namespace App\Http\Controllers\Api\Settings;

use App\Http\Controllers\Controller;
use App\Models\EsicSetting;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class EsicSettingController extends Controller
{
    public function show(Request $request)
    {
        if (! $request->user()->can('settings.view')) {
            return ApiResponse::forbidden();
        }

        $setting = EsicSetting::firstOrCreate(
            ['company_id' => $request->user()->company_id],
            [
                'employee_percentage' => 0.75,
                'employer_percentage' => 3.25,
                'eligibility_limit'   => 21000,
                'is_active'           => true,
            ]
        );

        return ApiResponse::success($setting, 'ESIC settings retrieved.');
    }

    public function update(Request $request)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'employee_percentage' => ['required', 'numeric', 'min:0'],
            'employer_percentage' => ['required', 'numeric', 'min:0'],
            'eligibility_limit'   => ['nullable', 'numeric', 'min:0'],
            'is_active'           => ['nullable', 'boolean'],
        ]);

        $setting = EsicSetting::firstOrCreate(['company_id' => $request->user()->company_id]);
        $setting->update($data);

        return ApiResponse::success($setting->fresh(), 'ESIC settings updated.');
    }
}
