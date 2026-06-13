<?php

namespace App\Reports;

use App\Models\PayrollItem;
use Illuminate\Http\Request;

class PayrollReport extends ReportDefinition
{
    public function key(): string { return 'payroll'; }
    public function title(): string { return 'Payroll Report'; }
    public function permission(): string { return 'payroll.export'; }

    public function filters(): array
    {
        return [
            ['key' => 'year', 'label' => 'Year', 'type' => 'text'],
            ['key' => 'month', 'label' => 'Month', 'type' => 'select', 'options' => range(1, 12)],
        ];
    }

    public function columns(): array
    {
        return [
            'employee' => 'Employee', 'code' => 'Code', 'period' => 'Period',
            'gross' => 'Gross', 'basic' => 'Basic',
            'pf' => 'PF', 'esic' => 'ESIC', 'pt' => 'PT', 'other' => 'Other Ded.',
            'deductions' => 'Total Ded.', 'net' => 'Net Pay',
        ];
    }

    protected function query(Request $request)
    {
        $query = PayrollItem::with(['employee', 'payroll']);
        if ($request->filled('year') || $request->filled('month')) {
            $query->whereHas('payroll', function ($q) use ($request) {
                if ($request->filled('year')) $q->where('year', $request->input('year'));
                if ($request->filled('month')) $q->where('month', $request->input('month'));
            });
        }
        return $query;
    }

    public function rows(Request $request): array
    {
        return $this->query($request)->get()->map(fn (PayrollItem $i) => [
            'employee'   => $i->employee->full_name ?? '',
            'code'       => $i->employee->employee_code ?? '',
            'period'     => sprintf('%04d-%02d', $i->payroll->year, $i->payroll->month),
            'gross'      => (float) $i->gross,
            'basic'      => (float) $i->basic,
            'pf'         => (float) $i->pf_employee,
            'esic'       => (float) $i->esic_employee,
            'pt'         => (float) $i->professional_tax,
            'other'      => (float) $i->other_deductions,
            'deductions' => (float) $i->total_deductions,
            'net'        => (float) $i->net_pay,
        ])->all();
    }

    public function summary(array $rows): array
    {
        return [
            'employee'   => 'TOTAL',
            'gross'      => $this->sum($rows, 'gross'),
            'pf'         => $this->sum($rows, 'pf'),
            'esic'       => $this->sum($rows, 'esic'),
            'pt'         => $this->sum($rows, 'pt'),
            'deductions' => $this->sum($rows, 'deductions'),
            'net'        => $this->sum($rows, 'net'),
        ];
    }
}
