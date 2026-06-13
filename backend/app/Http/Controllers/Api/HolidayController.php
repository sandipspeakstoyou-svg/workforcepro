<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Holiday;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class HolidayController extends Controller
{
    /** Everyone can see the holiday calendar. */
    public function index(Request $request)
    {
        $query = Holiday::where('is_active', true);
        if ($year = $request->query('year')) {
            $query->whereYear('date', $year);
        }
        return ApiResponse::success($query->orderBy('date')->get(), 'Holiday calendar.');
    }

    protected function canManage(Request $request): bool
    {
        return $request->user()->can('crm.create')
            || in_array($request->user()->role, ['company_admin', 'hr_manager'], true);
    }

    public function store(Request $request)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden('Only HR or Admin can define holidays.');
        }
        $data = $request->validate([
            'date' => ['required', 'date'],
            'name' => ['required', 'string', 'max:255'],
            'type' => ['nullable', Rule::in(['public', 'optional'])],
        ]);
        $holiday = Holiday::create($data + ['type' => $data['type'] ?? 'public']);
        return ApiResponse::created($holiday, 'Holiday added.');
    }

    public function update(Request $request, Holiday $holiday)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden();
        }
        $data = $request->validate([
            'date' => ['sometimes', 'required', 'date'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['nullable', Rule::in(['public', 'optional'])],
            'is_active' => ['nullable', 'boolean'],
        ]);
        $holiday->update($data);
        return ApiResponse::success($holiday, 'Holiday updated.');
    }

    public function destroy(Request $request, Holiday $holiday)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden();
        }
        $holiday->delete();
        return ApiResponse::success(null, 'Holiday removed.');
    }
}
