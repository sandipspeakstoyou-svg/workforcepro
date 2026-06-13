<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AttendanceResource;
use App\Models\Attendance;
use App\Models\Employee;
use App\Services\AttendanceService;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AttendanceController extends Controller
{
    use HandlesApiQuery;

    public function __construct(protected AttendanceService $service) {}

    /** Resolve the employee record for the authenticated user. */
    protected function currentEmployee(Request $request): ?Employee
    {
        return $request->user()->employee;
    }

    /** Self check-in (Flutter sends latitude/longitude). */
    public function checkIn(Request $request)
    {
        $data = $request->validate([
            'latitude'  => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'type'      => ['nullable', Rule::in(['office', 'work_from_home', 'field_visit', 'outside'])],
        ]);

        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        try {
            $attendance = $this->service->checkIn($employee, $data['latitude'] ?? null, $data['longitude'] ?? null, $data['type'] ?? null);
        } catch (\RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        // Seed the day's location trail with the check-in coordinates (point #1).
        if (! is_null($data['latitude'] ?? null) && ! is_null($data['longitude'] ?? null)) {
            \App\Models\LocationPing::create([
                'company_id'  => $employee->company_id,
                'employee_id' => $employee->id,
                'latitude'    => $data['latitude'],
                'longitude'   => $data['longitude'],
                'address'     => 'Check-in',
                'recorded_at' => now(),
            ]);
        }

        return ApiResponse::success(new AttendanceResource($attendance), 'Checked in successfully.');
    }

    /** Self check-out. */
    public function checkOut(Request $request)
    {
        $data = $request->validate([
            'latitude'  => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'type'      => ['nullable', Rule::in(['office', 'work_from_home', 'field_visit', 'outside'])],
        ]);

        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        try {
            $attendance = $this->service->checkOut($employee, $data['latitude'] ?? null, $data['longitude'] ?? null, $data['type'] ?? null);
        } catch (\RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        return ApiResponse::success(new AttendanceResource($attendance), 'Checked out successfully.');
    }

    /** Today's attendance status for the current user (drives the check-in gate UI). */
    public function today(Request $request)
    {
        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::success(['checked_in' => false, 'attendance' => null]);
        }

        $attendance = $this->service->todayRecord($employee);

        return ApiResponse::success([
            'checked_in'  => (bool) $attendance?->check_in_at,
            'checked_out' => (bool) $attendance?->check_out_at,
            'attendance'  => $attendance ? new AttendanceResource($attendance) : null,
        ]);
    }

    /** My attendance history. */
    public function myHistory(Request $request)
    {
        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        $query = Attendance::where('employee_id', $employee->id);
        $this->applyDateRange($query, $request);

        return ApiResponse::success(
            AttendanceResource::collection($query->orderByDesc('date')->paginate($this->perPage($request))),
            'Attendance history.'
        );
    }

    /** Company-wide attendance list (admin/HR/manager). */
    public function index(Request $request)
    {
        if (! $request->user()->can('attendance.view')) {
            return ApiResponse::forbidden();
        }

        $query = Attendance::with('employee');
        $this->applyApiQuery($query, $request,
            searchable: [],
            filterable: ['status', 'employee_id', 'is_late', 'is_early_leaving'],
            sortable:   ['date', 'created_at'],
        );
        $this->applyDateRange($query, $request);

        return ApiResponse::success(
            AttendanceResource::collection($query->paginate($this->perPage($request))),
            'Attendance retrieved.'
        );
    }

    /** Manual attendance entry by admin/HR. */
    public function storeManual(Request $request)
    {
        if (! $request->user()->can('attendance.create')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'employee_id'  => ['required', Rule::exists('employees', 'id')->where('company_id', $request->user()->company_id)],
            'date'         => ['required', 'date'],
            'check_in_at'  => ['nullable', 'date'],
            'check_out_at' => ['nullable', 'date'],
            'status'       => ['required', Rule::in(['present', 'absent', 'half_day', 'leave', 'holiday', 'weekend'])],
            'notes'        => ['nullable', 'string'],
        ]);

        $worked = 0;
        if (! empty($data['check_in_at']) && ! empty($data['check_out_at'])) {
            $worked = \Carbon\Carbon::parse($data['check_in_at'])->diffInMinutes(\Carbon\Carbon::parse($data['check_out_at']));
        }

        $attendance = Attendance::updateOrCreate(
            ['employee_id' => $data['employee_id'], 'date' => $data['date']],
            array_merge($data, ['is_manual' => true, 'worked_minutes' => $worked])
        );

        return ApiResponse::created(new AttendanceResource($attendance), 'Manual attendance saved.');
    }

    /** Employee requests regularization for a date. */
    public function requestRegularization(Request $request)
    {
        $data = $request->validate([
            'date'   => ['required', 'date'],
            'reason' => ['required', 'string'],
            'check_in_at'  => ['nullable', 'date'],
            'check_out_at' => ['nullable', 'date'],
        ]);

        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        $attendance = Attendance::updateOrCreate(
            ['employee_id' => $employee->id, 'date' => $data['date']],
            [
                'company_id' => $employee->company_id,
                'regularization_status' => 'pending',
                'regularization_reason' => $data['reason'],
                'check_in_at'  => $data['check_in_at'] ?? null,
                'check_out_at' => $data['check_out_at'] ?? null,
            ]
        );

        return ApiResponse::success(new AttendanceResource($attendance), 'Regularization requested.');
    }

    /** Approve / reject a regularization (manager/HR). */
    public function actOnRegularization(Request $request, Attendance $attendance)
    {
        if (! $request->user()->can('attendance.approve')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'action' => ['required', Rule::in(['approve', 'reject'])],
        ]);

        $attendance->update([
            'regularization_status' => $data['action'] === 'approve' ? 'approved' : 'rejected',
            'approved_by' => $request->user()->id,
            'status' => $data['action'] === 'approve' ? 'present' : $attendance->status,
        ]);

        return ApiResponse::success(new AttendanceResource($attendance), 'Regularization ' . $data['action'] . 'd.');
    }

    protected function applyDateRange($query, Request $request): void
    {
        if ($from = $request->query('from')) {
            $query->whereDate('date', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $query->whereDate('date', '<=', $to);
        }
        if ($month = $request->query('month')) { // YYYY-MM
            [$y, $m] = array_pad(explode('-', $month), 2, null);
            if ($y && $m) {
                $query->whereYear('date', $y)->whereMonth('date', $m);
            }
        }
    }
}
