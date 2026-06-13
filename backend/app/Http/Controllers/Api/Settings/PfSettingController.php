<?php

namespace App\Http\Controllers\Api\Settings;

use App\Http\Controllers\Controller;
use App\Models\PfSetting;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class PfSettingController extends Controller
{
    public function show(Request $request)
    {
        if (! $request->user()->can('settings.view')) {
            return ApiResponse::forbidden();
        }

        $setting = PfSetting::firstOrCreate(
            ['company_id' => $request->user()->company_id],
            [
                'employee_contribution' => 12,
                'employer_contribution' => 12,
                'eps_percentage'        => 8.33,
                'wage_ceiling'          => 15000,
                'cap_on_ceiling'        => true,
                'is_active'             => true,
            ]
        );

        return ApiResponse::success($setting, 'PF settings retrieved.');
    }

    public function update(Request $request)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'employee_contribution' => ['required', 'numeric', 'min:0'],
            'employer_contribution' => ['required', 'numeric', 'min:0'],
            'eps_percentage'        => ['nullable', 'numeric', 'min:0'],
            'wage_ceiling'          => ['nullable', 'numeric', 'min:0'],
            'cap_on_ceiling'        => ['nullable', 'boolean'],
            'is_active'             => ['nullable', 'boolean'],
        ]);

        $setting = PfSetting::firstOrCreate(['company_id' => $request->user()->company_id]);
        $setting->update($data);

        return ApiResponse::success($setting->fresh(), 'PF settings updated.');
    }
}
