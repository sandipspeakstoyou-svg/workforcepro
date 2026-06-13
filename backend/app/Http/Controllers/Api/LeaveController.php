<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LeaveResource;
use App\Models\Employee;
use App\Models\Leave;
use App\Models\LeaveBalance;
use App\Services\LeaveService;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LeaveController extends Controller
{
    use HandlesApiQuery;

    public function __construct(protected LeaveService $service) {}

    /** Resolve the employee record for the authenticated user. */
    protected function currentEmployee(Request $request): ?Employee
    {
        return $request->user()->employee;
    }

    /** Company-wide leave list (admin/HR/manager). */
    public function index(Request $request)
    {
        if (! $request->user()->can('leave.view')) {
            return ApiResponse::forbidden();
        }

        $query = Leave::with(['employee', 'leaveType']);
        $this->applyApiQuery(
            $query, $request,
            searchable: [],
            filterable: ['status', 'employee_id', 'leave_type_id'],
            sortable:   ['from_date', 'to_date', 'created_at'],
        );
        $this->applyDateRange($query, $request);

        return ApiResponse::success(
            LeaveResource::collection($query->paginate($this->perPage($request))),
            'Leaves retrieved.'
        );
    }

    /** Current employee's own leaves. */
    public function myLeaves(Request $request)
    {
        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        $query = Leave::with('leaveType')->where('employee_id', $employee->id);
        $this->applyDateRange($query, $request);

        return ApiResponse::success(
            LeaveResource::collection($query->orderByDesc('from_date')->paginate($this->perPage($request))),
            'My leaves.'
        );
    }

    /** Leave balances for the year (current employee, or ?employee_id= for admin). */
    public function balances(Request $request)
    {
        $year = (int) $request->query('year', now()->year);

        if ($employeeId = $request->query('employee_id')) {
            if (! $request->user()->can('leave.view')) {
                return ApiResponse::forbidden();
            }
            $employee = Employee::findOrFail($employeeId);
        } else {
            $employee = $this->currentEmployee($request);
            if (! $employee) {
                return ApiResponse::error('No employee profile linked to your account.', 422);
            }
        }

        $balances = LeaveBalance::with('leaveType')
            ->where('employee_id', $employee->id)
            ->where('year', $year)
            ->get();

        $data = $balances->map(fn (LeaveBalance $b) => [
            'id'            => $b->id,
            'year'          => $b->year,
            'allocated'     => $b->allocated,
            'used'          => $b->used,
            'pending'       => $b->pending,
            'available'     => (float) $b->allocated - (float) $b->used - (float) $b->pending,
            'leave_type'    => $b->leaveType ? [
                'id'   => $b->leaveType->id,
                'name' => $b->leaveType->name,
                'code' => $b->leaveType->code,
            ] : null,
        ]);

        return ApiResponse::success($data, 'Leave balances.');
    }

    /** Apply for leave. */
    public function apply(Request $request)
    {
        if (! $request->user()->can('leave.create')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'leave_type_id' => ['required', Rule::exists('leave_types', 'id')->where('company_id', $request->user()->company_id)],
            'from_date'     => ['required', 'date'],
            'to_date'       => ['required', 'date', 'after_or_equal:from_date'],
            'is_half_day'   => ['nullable', 'boolean'],
            'reason'        => ['nullable', 'string'],
        ]);

        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        try {
            $leave = $this->service->apply($employee, $data);
        } catch (\RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        return ApiResponse::created(
            new LeaveResource($leave->load(['employee', 'leaveType'])),
            'Leave applied.'
        );
    }

    /** Approve a leave request. */
    public function approve(Request $request, Leave $leave)
    {
        if (! $request->user()->can('leave.approve')) {
            return ApiResponse::forbidden();
        }

        if ($leave->status !== 'pending') {
            return ApiResponse::error('Only pending leaves can be approved.', 422);
        }

        $leave = $this->service->approve($leave, $request->user()->id);

        return ApiResponse::success(
            new LeaveResource($leave->load(['employee', 'leaveType'])),
            'Leave approved.'
        );
    }

    /** Reject a leave request. */
    public function reject(Request $request, Leave $leave)
    {
        if (! $request->user()->can('leave.approve')) {
            return ApiResponse::forbidden();
        }

        if ($leave->status !== 'pending') {
            return ApiResponse::error('Only pending leaves can be rejected.', 422);
        }

        $data = $request->validate([
            'rejection_reason' => ['nullable', 'string'],
        ]);

        $leave = $this->service->reject($leave, $request->user()->id, $data['rejection_reason'] ?? null);

        return ApiResponse::success(
            new LeaveResource($leave->load(['employee', 'leaveType'])),
            'Leave rejected.'
        );
    }

    /** Cancel a leave (employee cancels own, or admin cancels any). */
    public function cancel(Request $request, Leave $leave)
    {
        $employee = $this->currentEmployee($request);
        $isOwner  = $employee && $leave->employee_id === $employee->id;

        if (! $isOwner && ! $request->user()->can('leave.update')) {
            return ApiResponse::forbidden();
        }

        try {
            $leave = $this->service->cancel($leave);
        } catch (\RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        return ApiResponse::success(
            new LeaveResource($leave->load(['employee', 'leaveType'])),
            'Leave cancelled.'
        );
    }

    /** Approved leaves within a month (?month=YYYY-MM) or from/to range. */
    public function calendar(Request $request)
    {
        if (! $request->user()->can('leave.view')) {
            return ApiResponse::forbidden();
        }

        $query = Leave::with(['employee', 'leaveType'])->where('status', 'approved');
        $this->applyDateRange($query, $request);

        $data = $query->get()->map(fn (Leave $leave) => [
            'id'            => $leave->id,
            'employee_name' => $leave->employee?->full_name,
            'leave_type'    => $leave->leaveType?->name,
            'from_date'     => $leave->from_date?->toDateString(),
            'to_date'       => $leave->to_date?->toDateString(),
            'days'          => $leave->days,
        ]);

        return ApiResponse::success($data, 'Leave calendar.');
    }

    /** Apply ?from=/?to= and ?month=YYYY-MM filters against the leave date range. */
    protected function applyDateRange($query, Request $request): void
    {
        if ($from = $request->query('from')) {
            $query->whereDate('to_date', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $query->whereDate('from_date', '<=', $to);
        }
        if ($month = $request->query('month')) { // YYYY-MM
            [$y, $m] = array_pad(explode('-', $month), 2, null);
            if ($y && $m) {
                $start = sprintf('%04d-%02d-01', $y, $m);
                $end   = date('Y-m-t', strtotime($start));
                $query->whereDate('from_date', '<=', $end)
                      ->whereDate('to_date', '>=', $start);
            }
        }
    }
}
