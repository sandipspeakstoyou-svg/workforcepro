<?php

namespace App\Reports;

use App\Models\PayrollItem;
use Illuminate\Http\Request;

class PtReport extends StatutoryReport
{
    public function key(): string { return 'pt'; }
    public function title(): string { return 'Professional Tax Report'; }
    public function permission(): string { return 'pt.export'; }

    public function columns(): array
    {
        return [
            'employee' => 'Employee', 'code' => 'Code', 'period' => 'Period',
            'gross' => 'Gross', 'professional_tax' => 'Professional Tax',
        ];
    }

    public function rows(Request $request): array
    {
        return $this->baseQuery($request)->where('professional_tax', '>', 0)->get()->map(fn (PayrollItem $i) => [
            'employee'         => $i->employee->full_name ?? '',
            'code'             => $i->employee->employee_code ?? '',
            'period'           => sprintf('%04d-%02d', $i->payroll->year, $i->payroll->month),
            'gross'            => (float) $i->gross,
            'professional_tax' => (float) $i->professional_tax,
        ])->all();
    }

    public function summary(array $rows): array
    {
        return ['employee' => 'TOTAL', 'professional_tax' => $this->sum($rows, 'professional_tax')];
    }
}
