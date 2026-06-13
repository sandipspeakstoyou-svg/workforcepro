<?php

namespace App\Reports;

use App\Models\Employee;
use Illuminate\Http\Request;

class EmployeeReport extends ReportDefinition
{
    public function key(): string { return 'employees'; }
    public function title(): string { return 'Employee Report'; }
    public function permission(): string { return 'employees.export'; }

    public function filters(): array
    {
        return [
            ['key' => 'status', 'label' => 'Status', 'type' => 'select', 'options' => ['active', 'inactive', 'resigned', 'terminated', 'on_notice']],
            ['key' => 'department_id', 'label' => 'Department', 'type' => 'select'],
            ['key' => 'branch_id', 'label' => 'Branch', 'type' => 'select'],
        ];
    }

    public function columns(): array
    {
        return [
            'employee_code' => 'Code',
            'full_name'     => 'Name',
            'email'         => 'Email',
            'mobile'        => 'Mobile',
            'department'    => 'Department',
            'designation'   => 'Designation',
            'branch'        => 'Branch',
            'employment_type' => 'Type',
            'joining_date'  => 'Joining Date',
            'status'        => 'Status',
        ];
    }

    public function rows(Request $request): array
    {
        $query = Employee::with(['department', 'designation', 'branch']);

        foreach (['status', 'department_id', 'branch_id'] as $f) {
            if ($request->filled($f)) {
                $query->where($f, $request->input($f));
            }
        }

        return $query->get()->map(fn (Employee $e) => [
            'employee_code'   => $e->employee_code,
            'full_name'       => $e->full_name,
            'email'           => $e->email,
            'mobile'          => $e->mobile,
            'department'      => $e->department->name ?? '',
            'designation'     => $e->designation->name ?? '',
            'branch'          => $e->branch->name ?? '',
            'employment_type' => $e->employment_type,
            'joining_date'    => $e->joining_date?->toDateString() ?? '',
            'status'          => $e->status,
        ])->all();
    }
}
