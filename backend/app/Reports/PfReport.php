<?php

namespace App\Reports;

use App\Models\PayrollItem;
use Illuminate\Http\Request;

class PfReport extends StatutoryReport
{
    public function key(): string { return 'pf'; }
    public function title(): string { return 'PF Report'; }
    public function permission(): string { return 'pf.export'; }

    public function columns(): array
    {
        return [
            'employee' => 'Employee', 'code' => 'Code', 'uan' => 'UAN', 'period' => 'Period',
            'basic' => 'PF Wage', 'pf_employee' => 'Employee PF', 'pf_employer' => 'Employer PF', 'eps' => 'EPS',
        ];
    }

    public function rows(Request $request): array
    {
        return $this->baseQuery($request)->where('pf_employee', '>', 0)->get()->map(fn (PayrollItem $i) => [
            'employee'    => $i->employee->full_name ?? '',
            'code'        => $i->employee->employee_code ?? '',
            'uan'         => $i->employee->uan ?? '',
            'period'      => sprintf('%04d-%02d', $i->payroll->year, $i->payroll->month),
            'basic'       => (float) $i->basic,
            'pf_employee' => (float) $i->pf_employee,
            'pf_employer' => (float) $i->pf_employer,
            'eps'         => (float) $i->eps,
        ])->all();
    }

    public function summary(array $rows): array
    {
        return [
            'employee'    => 'TOTAL',
            'pf_employee' => $this->sum($rows, 'pf_employee'),
            'pf_employer' => $this->sum($rows, 'pf_employer'),
            'eps'         => $this->sum($rows, 'eps'),
        ];
    }
}
