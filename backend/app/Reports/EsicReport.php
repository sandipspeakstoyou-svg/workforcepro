<?php

namespace App\Reports;

use App\Models\PayrollItem;
use Illuminate\Http\Request;

class EsicReport extends StatutoryReport
{
    public function key(): string { return 'esic'; }
    public function title(): string { return 'ESIC Report'; }
    public function permission(): string { return 'esic.export'; }

    public function columns(): array
    {
        return [
            'employee' => 'Employee', 'code' => 'Code', 'esic_number' => 'ESIC No.', 'period' => 'Period',
            'gross' => 'Gross', 'esic_employee' => 'Employee ESIC', 'esic_employer' => 'Employer ESIC',
        ];
    }

    public function rows(Request $request): array
    {
        return $this->baseQuery($request)->where('esic_employee', '>', 0)->get()->map(fn (PayrollItem $i) => [
            'employee'      => $i->employee->full_name ?? '',
            'code'          => $i->employee->employee_code ?? '',
            'esic_number'   => $i->employee->esic_number ?? '',
            'period'        => sprintf('%04d-%02d', $i->payroll->year, $i->payroll->month),
            'gross'         => (float) $i->gross,
            'esic_employee' => (float) $i->esic_employee,
            'esic_employer' => (float) $i->esic_employer,
        ])->all();
    }

    public function summary(array $rows): array
    {
        return [
            'employee'      => 'TOTAL',
            'esic_employee' => $this->sum($rows, 'esic_employee'),
            'esic_employer' => $this->sum($rows, 'esic_employer'),
        ];
    }
}
