<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\SalaryStructure;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SalaryStructureController extends Controller
{
    /** Current active salary structure for an employee. */
    public function show(Request $request, Employee $employee)
    {
        if (! $request->user()->can('payroll.view')) {
            return ApiResponse::forbidden();
        }

        $structure = $employee->salaryStructure()->with('components')->first();
        return ApiResponse::success($structure);
    }

    /** Upsert the salary structure + components for an employee. */
    public function store(Request $request, Employee $employee)
    {
        if (! $request->user()->can('payroll.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'ctc'           => ['nullable', 'numeric', 'min:0'],
            'gross_monthly' => ['nullable', 'numeric', 'min:0'],
            'effective_from' => ['nullable', 'date'],
            'components'                 => ['required', 'array', 'min:1'],
            'components.*.name'          => ['required', 'string', 'max:255'],
            'components.*.type'          => ['required', Rule::in(['earning', 'deduction'])],
            'components.*.calculation'   => ['required', Rule::in(['fixed', 'percentage_of_basic', 'percentage_of_gross'])],
            'components.*.value'         => ['required', 'numeric', 'min:0'],
            'components.*.is_taxable'    => ['nullable', 'boolean'],
        ]);

        $structure = DB::transaction(function () use ($data, $employee) {
            // Deactivate prior structures.
            SalaryStructure::where('employee_id', $employee->id)->update(['is_active' => false]);

            $structure = SalaryStructure::create([
                'company_id'     => $employee->company_id,
                'employee_id'    => $employee->id,
                'ctc'            => $data['ctc'] ?? 0,
                'gross_monthly'  => $data['gross_monthly'] ?? 0,
                'effective_from' => $data['effective_from'] ?? now(),
                'is_active'      => true,
            ]);

            foreach ($data['components'] as $i => $c) {
                $structure->components()->create([
                    'company_id'  => $employee->company_id,
                    'name'        => $c['name'],
                    'type'        => $c['type'],
                    'calculation' => $c['calculation'],
                    'value'       => $c['value'],
                    'is_taxable'  => $c['is_taxable'] ?? true,
                    'sort_order'  => $i,
                ]);
            }

            return $structure;
        });

        return ApiResponse::created($structure->load('components'), 'Salary structure saved.');
    }
}
