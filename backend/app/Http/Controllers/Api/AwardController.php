<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Award;
use App\Models\Employee;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AwardController extends Controller
{
    use HandlesApiQuery;

    protected function canManage(Request $request): bool
    {
        return in_array($request->user()->role, ['company_admin', 'hr_manager'], true);
    }

    /** All awards (admin/HR/managers) — company-wide recognition wall. */
    public function index(Request $request)
    {
        $query = Award::with(['employee:id,first_name,last_name,photo', 'issuer:id,name']);
        $this->applyApiQuery($query, $request,
            searchable: ['title', 'description'],
            filterable: ['type', 'employee_id'],
            sortable:   ['award_date', 'created_at'],
        );
        return ApiResponse::success($query->orderByDesc('award_date')->paginate($this->perPage($request)), 'Awards.');
    }

    /** The current employee's own awards. */
    public function mine(Request $request)
    {
        $employee = $request->user()->employee;
        if (! $employee) {
            return ApiResponse::success([]);
        }
        $awards = Award::with('issuer:id,name')
            ->where('employee_id', $employee->id)
            ->orderByDesc('award_date')->get();

        return ApiResponse::success($awards, 'My awards.');
    }

    public function store(Request $request)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden('Only Admin or HR can issue awards.');
        }
        $data = $request->validate([
            'employee_id' => ['required', Rule::exists('employees', 'id')->where('company_id', $request->user()->company_id)],
            'type'        => ['required', Rule::in(['award', 'reward', 'achievement', 'appreciation'])],
            'title'       => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'award_date'  => ['nullable', 'date'],
            'reward_value' => ['nullable', 'numeric', 'min:0'],
        ]);

        $award = Award::create($data + [
            'award_date' => $data['award_date'] ?? now()->toDateString(),
            'issued_by'  => $request->user()->id,
        ]);

        return ApiResponse::created($award->load('employee:id,first_name,last_name', 'issuer:id,name'), 'Award issued.');
    }

    public function destroy(Request $request, Award $award)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden();
        }
        $award->delete();
        return ApiResponse::success(null, 'Award removed.');
    }

    /** Printable appreciation certificate (PDF). Employee may fetch their own. */
    public function certificate(Request $request, Award $award)
    {
        $user = $request->user();
        $isOwner = $user->employee && $user->employee->id === $award->employee_id;
        if (! $isOwner && ! $this->canManage($request) && ! in_array($user->role, ['manager', 'coordinator'], true)) {
            return ApiResponse::forbidden();
        }

        $award->load('employee', 'company', 'issuer:id,name');
        $company = $award->company;

        $pdf = Pdf::loadView('awards.certificate', [
            'award'    => $award,
            'employee' => $award->employee,
            'company'  => $company,
            'logoPath' => $company->logo ? Storage::disk('public')->path($company->logo) : null,
        ])->setPaper('a4', 'landscape');

        return $pdf->download('certificate-' . $award->employee->employee_code . '-' . $award->id . '.pdf');
    }
}
