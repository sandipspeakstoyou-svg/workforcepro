<?php

namespace App\Reports;

use App\Models\Attendance;
use Illuminate\Http\Request;

class AttendanceReport extends ReportDefinition
{
    public function key(): string { return 'attendance'; }
    public function title(): string { return 'Attendance Report'; }
    public function permission(): string { return 'attendance.export'; }

    public function filters(): array
    {
        return [
            ['key' => 'from', 'label' => 'From', 'type' => 'date'],
            ['key' => 'to', 'label' => 'To', 'type' => 'date'],
            ['key' => 'employee_id', 'label' => 'Employee', 'type' => 'select'],
            ['key' => 'status', 'label' => 'Status', 'type' => 'select', 'options' => ['present', 'absent', 'half_day', 'leave']],
        ];
    }

    public function columns(): array
    {
        return [
            'date'      => 'Date',
            'employee'  => 'Employee',
            'code'      => 'Code',
            'check_in'  => 'Check In',
            'check_out' => 'Check Out',
            'worked_hours' => 'Worked Hrs',
            'status'    => 'Status',
            'late'      => 'Late',
            'type'      => 'Location',
        ];
    }

    public function rows(Request $request): array
    {
        $query = Attendance::with('employee');

        if ($request->filled('from')) $query->whereDate('date', '>=', $request->input('from'));
        if ($request->filled('to'))   $query->whereDate('date', '<=', $request->input('to'));
        if ($request->filled('employee_id')) $query->where('employee_id', $request->input('employee_id'));
        if ($request->filled('status')) $query->where('status', $request->input('status'));

        return $query->orderByDesc('date')->get()->map(fn (Attendance $a) => [
            'date'        => $a->date?->toDateString(),
            'employee'    => $a->employee->full_name ?? '',
            'code'        => $a->employee->employee_code ?? '',
            'check_in'    => $a->check_in_at?->format('H:i'),
            'check_out'   => $a->check_out_at?->format('H:i'),
            'worked_hours' => round(($a->worked_minutes ?? 0) / 60, 2),
            'status'      => $a->status,
            'late'        => $a->is_late ? 'Yes' : 'No',
            'type'        => $a->check_in_type,
        ])->all();
    }

    public function summary(array $rows): array
    {
        return [
            'date'     => 'TOTAL',
            'employee' => count($rows) . ' records',
            'worked_hours' => $this->sum($rows, 'worked_hours'),
        ];
    }
}
