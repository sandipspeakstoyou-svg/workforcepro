<?php

namespace App\Reports;

use App\Models\Leave;
use Illuminate\Http\Request;

class LeaveReport extends ReportDefinition
{
    public function key(): string { return 'leave'; }
    public function title(): string { return 'Leave Report'; }
    public function permission(): string { return 'leave.export'; }

    public function filters(): array
    {
        return [
            ['key' => 'from', 'label' => 'From', 'type' => 'date'],
            ['key' => 'to', 'label' => 'To', 'type' => 'date'],
            ['key' => 'status', 'label' => 'Status', 'type' => 'select', 'options' => ['pending', 'approved', 'rejected', 'cancelled']],
            ['key' => 'employee_id', 'label' => 'Employee', 'type' => 'select'],
        ];
    }

    public function columns(): array
    {
        return [
            'employee'   => 'Employee',
            'code'       => 'Code',
            'leave_type' => 'Leave Type',
            'from_date'  => 'From',
            'to_date'    => 'To',
            'days'       => 'Days',
            'status'     => 'Status',
            'reason'     => 'Reason',
        ];
    }

    public function rows(Request $request): array
    {
        $query = Leave::with(['employee', 'leaveType']);

        if ($request->filled('from')) $query->whereDate('from_date', '>=', $request->input('from'));
        if ($request->filled('to'))   $query->whereDate('to_date', '<=', $request->input('to'));
        if ($request->filled('status')) $query->where('status', $request->input('status'));
        if ($request->filled('employee_id')) $query->where('employee_id', $request->input('employee_id'));

        return $query->orderByDesc('from_date')->get()->map(fn (Leave $l) => [
            'employee'   => $l->employee->full_name ?? '',
            'code'       => $l->employee->employee_code ?? '',
            'leave_type' => $l->leaveType->name ?? '',
            'from_date'  => $l->from_date?->toDateString(),
            'to_date'    => $l->to_date?->toDateString(),
            'days'       => $l->days,
            'status'     => $l->status,
            'reason'     => $l->reason,
        ])->all();
    }

    public function summary(array $rows): array
    {
        return ['employee' => 'TOTAL', 'days' => $this->sum($rows, 'days')];
    }
}
