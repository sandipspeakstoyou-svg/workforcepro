<?php

namespace App\Reports;

use App\Models\Enquiry;
use Illuminate\Http\Request;

class SalesReport extends ReportDefinition
{
    public function key(): string { return 'sales'; }
    public function title(): string { return 'Sales / CRM Report'; }
    public function permission(): string { return 'crm.export'; }

    public function filters(): array
    {
        return [
            ['key' => 'from', 'label' => 'From', 'type' => 'date'],
            ['key' => 'to', 'label' => 'To', 'type' => 'date'],
            ['key' => 'status', 'label' => 'Status', 'type' => 'select', 'options' => Enquiry::STATUSES],
            ['key' => 'is_lead', 'label' => 'Leads only', 'type' => 'select', 'options' => [1]],
        ];
    }

    public function columns(): array
    {
        return [
            'name'         => 'Contact',
            'company_name' => 'Company',
            'phone'        => 'Phone',
            'email'        => 'Email',
            'source'       => 'Source',
            'status'       => 'Status',
            'assignee'     => 'Assigned To',
            'estimated_value' => 'Est. Value',
            'next_follow_up'  => 'Next Follow-up',
            'created'      => 'Created',
        ];
    }

    public function rows(Request $request): array
    {
        $query = Enquiry::with('assignee:id,name');

        if ($request->filled('from')) $query->whereDate('created_at', '>=', $request->input('from'));
        if ($request->filled('to'))   $query->whereDate('created_at', '<=', $request->input('to'));
        if ($request->filled('status')) $query->where('status', $request->input('status'));
        if ($request->filled('is_lead')) $query->where('is_lead', true);

        return $query->orderByDesc('created_at')->get()->map(fn (Enquiry $e) => [
            'name'         => $e->name,
            'company_name' => $e->company_name,
            'phone'        => $e->phone,
            'email'        => $e->email,
            'source'       => $e->source,
            'status'       => $e->status,
            'assignee'     => $e->assignee->name ?? '',
            'estimated_value' => $e->estimated_value ? (float) $e->estimated_value : '',
            'next_follow_up'  => $e->next_follow_up_at?->toDateString() ?? '',
            'created'      => $e->created_at?->toDateString(),
        ])->all();
    }

    public function summary(array $rows): array
    {
        $won = count(array_filter($rows, fn ($r) => $r['status'] === 'won'));
        return [
            'name'   => 'TOTAL',
            'company_name' => count($rows) . ' leads',
            'status' => $won . ' won',
            'estimated_value' => $this->sum($rows, 'estimated_value'),
        ];
    }
}
