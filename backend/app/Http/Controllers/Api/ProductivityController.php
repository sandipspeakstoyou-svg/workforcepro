<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\DailyUpdate;
use App\Models\Employee;
use App\Models\Project;
use App\Models\Task;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class ProductivityController extends Controller
{
    /** Productivity summary for a single employee. */
    public function employee(Request $request)
    {
        $companyId = $request->user()->company_id;

        $data = $request->validate([
            'employee_id' => ['nullable', 'integer'],
            'from'        => ['nullable', 'date'],
            'to'          => ['nullable', 'date'],
        ]);

        // Default to the current user's own employee record.
        if (! empty($data['employee_id'])) {
            $employee = Employee::find($data['employee_id']);
        } else {
            $employee = $request->user()->employee;
        }

        if (! $employee) {
            return ApiResponse::error('Employee not found.', 422);
        }

        $from = ! empty($data['from']) ? Carbon::parse($data['from'])->startOfDay() : now()->startOfMonth();
        $to   = ! empty($data['to']) ? Carbon::parse($data['to'])->endOfDay() : now()->endOfDay();

        return ApiResponse::success(
            $this->employeeMetrics($employee, $from, $to),
            'Employee productivity.'
        );
    }

    /** Team productivity for a manager's reportees (or all employees for admins). */
    public function team(Request $request)
    {
        if (! $request->user()->can('productivity.view')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to'   => ['nullable', 'date'],
        ]);

        $from = ! empty($data['from']) ? Carbon::parse($data['from'])->startOfDay() : now()->startOfMonth();
        $to   = ! empty($data['to']) ? Carbon::parse($data['to'])->endOfDay() : now()->endOfDay();

        $user = $request->user();
        $isAdmin = $user->isSuperAdmin() || $user->role === 'admin' || $user->hasRole('admin');

        $query = Employee::query();
        if (! $isAdmin) {
            $managerId = $user->employee?->id;
            $query->where('reporting_manager_id', $managerId);
        }

        $employees = $query->get();

        $summary = [];
        foreach ($employees as $employee) {
            $metrics = $this->employeeMetrics($employee, $from, $to);
            $summary[] = array_merge(['employee_id' => $employee->id, 'name' => $employee->full_name], $metrics);
        }

        $count = max(count($summary), 1);

        $totals = [
            'team_size'             => count($summary),
            'tasks_assigned'        => array_sum(array_column($summary, 'tasks_assigned')),
            'tasks_completed'       => array_sum(array_column($summary, 'tasks_completed')),
            'delayed_tasks'         => array_sum(array_column($summary, 'tasks_overdue')),
            'team_productivity'     => round(array_sum(array_column($summary, 'attendance_percentage')) / $count, 2),
            'project_progress_avg'  => round((float) Project::avg('progress'), 2),
            'resource_utilization'  => $this->resourceUtilization($employees->pluck('id')->all()),
        ];

        return ApiResponse::success([
            'employees' => $summary,
            'totals'    => $totals,
        ], 'Team productivity.');
    }

    /** Compute the per-employee metric set for a date range. */
    protected function employeeMetrics(Employee $employee, Carbon $from, Carbon $to): array
    {
        $today = now()->startOfDay();

        $tasksAssigned = Task::where('assignee_id', $employee->id)->count();
        $tasksCompleted = Task::where('assignee_id', $employee->id)
            ->where('status', 'completed')->count();
        $tasksPending = Task::where('assignee_id', $employee->id)
            ->where('status', '!=', 'completed')->count();
        $tasksOverdue = Task::where('assignee_id', $employee->id)
            ->where('status', '!=', 'completed')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<', $today)
            ->count();

        // Attendance: present days vs working days in range.
        $presentDays = Attendance::where('employee_id', $employee->id)
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->whereIn('status', ['present', 'half_day'])
            ->count();
        $workingDays = $this->workingDays($from, $to);
        $attendancePercentage = $workingDays > 0 ? round(($presentDays / $workingDays) * 100, 2) : 0.0;

        $dailyUpdatesSubmitted = DailyUpdate::where('employee_id', $employee->id)
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->count();

        return [
            'tasks_assigned'         => $tasksAssigned,
            'tasks_completed'        => $tasksCompleted,
            'tasks_pending'          => $tasksPending,
            'tasks_overdue'          => $tasksOverdue,
            'attendance_percentage'  => $attendancePercentage,
            'daily_updates_submitted' => $dailyUpdatesSubmitted,
        ];
    }

    /** Average actual/estimated hours ratio across the given employees' tasks. */
    protected function resourceUtilization(array $employeeIds): float
    {
        if (empty($employeeIds)) {
            return 0.0;
        }

        $estimated = (float) Task::whereIn('assignee_id', $employeeIds)->sum('estimated_hours');
        $actual = (float) Task::whereIn('assignee_id', $employeeIds)->sum('actual_hours');

        if ($estimated <= 0) {
            return 0.0;
        }

        return round(($actual / $estimated) * 100, 2);
    }

    /** Count Mon-Sat working days in the range (Sunday treated as weekend). */
    protected function workingDays(Carbon $from, Carbon $to): int
    {
        $days = 0;
        $cursor = $from->copy()->startOfDay();
        $end = $to->copy()->startOfDay();

        while ($cursor->lte($end)) {
            if (! $cursor->isSunday()) {
                $days++;
            }
            $cursor->addDay();
        }

        return $days;
    }
}
