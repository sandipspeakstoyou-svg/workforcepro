<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DailyUpdateResource;
use App\Models\DailyUpdate;
use App\Models\Employee;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DailyUpdateController extends Controller
{
    use HandlesApiQuery;

    /** Resolve the employee record for the authenticated user. */
    protected function currentEmployee(Request $request): ?Employee
    {
        return $request->user()->employee;
    }

    /** Current employee submits a daily update. */
    public function store(Request $request)
    {
        if (! $request->user()->can('daily_updates.create')) {
            return ApiResponse::forbidden();
        }

        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        $companyId = $request->user()->company_id;

        $data = $request->validate([
            'project_id'     => ['nullable', Rule::exists('projects', 'id')->where('company_id', $companyId)],
            'task_id'        => ['nullable', Rule::exists('tasks', 'id')->where('company_id', $companyId)],
            'date'           => ['required', 'date'],
            'work_completed' => ['required', 'string'],
            'hours_worked'   => ['nullable', 'numeric', 'min:0'],
            'challenges'     => ['nullable', 'string'],
            'blockers'       => ['nullable', 'string'],
            'tomorrow_plan'  => ['nullable', 'string'],
            'attachments'    => ['nullable', 'array'],
        ]);

        $data['employee_id'] = $employee->id;
        $data['status'] = 'submitted';

        $update = DailyUpdate::create($data);

        return ApiResponse::created(
            new DailyUpdateResource($update->load(['employee', 'project', 'task'])),
            'Daily update submitted.'
        );
    }

    /** Current employee's own updates (filter by date range). */
    public function mine(Request $request)
    {
        $employee = $this->currentEmployee($request);
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        $query = DailyUpdate::with(['project', 'task'])
            ->where('employee_id', $employee->id);

        $this->applyDateRange($query, $request);

        return ApiResponse::success(
            DailyUpdateResource::collection($query->orderByDesc('date')->paginate($this->perPage($request))),
            'My daily updates.'
        );
    }

    /** All updates (admin / reviewer view). */
    public function index(Request $request)
    {
        if (! $request->user()->can('daily_updates.view')) {
            return ApiResponse::forbidden();
        }

        $query = DailyUpdate::with(['employee', 'project', 'task']);

        $this->applyApiQuery(
            $query, $request,
            searchable: [],
            filterable: ['employee_id', 'status', 'project_id'],
            sortable:   ['date', 'status', 'created_at'],
        );
        $this->applyDateRange($query, $request);

        return ApiResponse::success(
            DailyUpdateResource::collection($query->paginate($this->perPage($request))),
            'Daily updates retrieved.'
        );
    }

    /** Coordinator review step. */
    public function coordinatorReview(Request $request, DailyUpdate $dailyUpdate)
    {
        if (! $request->user()->can('daily_updates.approve')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'coordinator_remarks' => ['nullable', 'string'],
        ]);

        $dailyUpdate->update([
            'status'                  => 'coordinator_reviewed',
            'coordinator_id'          => $request->user()->id,
            'coordinator_reviewed_at' => now(),
            'coordinator_remarks'     => $data['coordinator_remarks'] ?? null,
        ]);

        return ApiResponse::success(
            new DailyUpdateResource($dailyUpdate->fresh()->load(['employee', 'project', 'task'])),
            'Daily update reviewed by coordinator.'
        );
    }

    /** Manager approval / rejection step. */
    public function managerApprove(Request $request, DailyUpdate $dailyUpdate)
    {
        if (! $request->user()->can('daily_updates.approve')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'action'          => ['required', Rule::in(['approve', 'reject'])],
            'manager_remarks' => ['nullable', 'string'],
        ]);

        $dailyUpdate->update([
            'status'              => $data['action'] === 'approve' ? 'manager_approved' : 'rejected',
            'manager_id'          => $request->user()->id,
            'manager_approved_at' => now(),
            'manager_remarks'     => $data['manager_remarks'] ?? null,
        ]);

        return ApiResponse::success(
            new DailyUpdateResource($dailyUpdate->fresh()->load(['employee', 'project', 'task'])),
            'Daily update ' . ($data['action'] === 'approve' ? 'approved' : 'rejected') . '.'
        );
    }

    protected function applyDateRange($query, Request $request): void
    {
        if ($from = $request->query('from')) {
            $query->whereDate('date', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $query->whereDate('date', '<=', $to);
        }
    }
}
