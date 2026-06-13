<?php

namespace App\Reports;

use App\Models\PayrollItem;
use Illuminate\Http\Request;

/**
 * Base for PF / ESIC / PT statutory reports derived from payroll_items.
 * Subclasses set $variant to choose the columns + ability.
 */
abstract class StatutoryReport extends ReportDefinition
{
    protected string $variant = 'pf';

    public function filters(): array
    {
        return [
            ['key' => 'year', 'label' => 'Year', 'type' => 'text'],
            ['key' => 'month', 'label' => 'Month', 'type' => 'select', 'options' => range(1, 12)],
        ];
    }

    protected function baseQuery(Request $request)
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
}
