<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LeaveTypeResource;
use App\Models\LeaveType;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;

class LeaveTypeController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('leave.view')) {
            return ApiResponse::forbidden();
        }

        $query = LeaveType::query();
        $this->applyApiQuery(
            $query, $request,
            searchable: ['name', 'code'],
            filterable: ['is_active', 'is_paid', 'carry_forward'],
            sortable:   ['name', 'code', 'annual_quota', 'created_at'],
        );

        return ApiResponse::success(
            LeaveTypeResource::collection($query->paginate($this->perPage($request))),
            'Leave types retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('leave.create')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'name'              => ['required', 'string', 'max:255'],
            'code'              => ['required', 'string', 'max:50'],
            'annual_quota'      => ['required', 'numeric', 'min:0'],
            'is_paid'           => ['nullable', 'boolean'],
            'carry_forward'     => ['nullable', 'boolean'],
            'max_carry_forward' => ['nullable', 'numeric', 'min:0'],
            'is_active'         => ['nullable', 'boolean'],
        ]);

        $leaveType = LeaveType::create($data);

        return ApiResponse::created(new LeaveTypeResource($leaveType), 'Leave type created.');
    }

    public function show(Request $request, LeaveType $leaveType)
    {
        if (! $request->user()->can('leave.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(new LeaveTypeResource($leaveType));
    }

    public function update(Request $request, LeaveType $leaveType)
    {
        if (! $request->user()->can('leave.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'name'              => ['sometimes', 'required', 'string', 'max:255'],
            'code'              => ['sometimes', 'required', 'string', 'max:50'],
            'annual_quota'      => ['sometimes', 'required', 'numeric', 'min:0'],
            'is_paid'           => ['nullable', 'boolean'],
            'carry_forward'     => ['nullable', 'boolean'],
            'max_carry_forward' => ['nullable', 'numeric', 'min:0'],
            'is_active'         => ['nullable', 'boolean'],
        ]);

        $leaveType->update($data);

        return ApiResponse::success(new LeaveTypeResource($leaveType->fresh()), 'Leave type updated.');
    }

    public function destroy(Request $request, LeaveType $leaveType)
    {
        if (! $request->user()->can('leave.delete')) {
            return ApiResponse::forbidden();
        }

        $leaveType->delete();

        return ApiResponse::success(null, 'Leave type deleted.');
    }
}
