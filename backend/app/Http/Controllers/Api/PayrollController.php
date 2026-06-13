<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payroll;
use App\Models\PayrollItem;
use App\Services\Payroll\PayrollService;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class PayrollController extends Controller
{
    use HandlesApiQuery;

    public function __construct(protected PayrollService $service) {}

    public function index(Request $request)
    {
        if (! $request->user()->can('payroll.view')) {
            return ApiResponse::forbidden();
        }

        $query = Payroll::withCount('items');
        $this->applyApiQuery($query, $request,
            searchable: ['title'],
            filterable: ['status', 'year', 'month'],
            sortable:   ['year', 'month', 'created_at'],
        );

        return ApiResponse::success($query->paginate($this->perPage($request)), 'Payroll runs.');
    }

    /** Generate (or regenerate while draft) a payroll run for a month. */
    public function generate(Request $request)
    {
        if (! $request->user()->can('payroll.create')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'year'  => ['required', 'integer', 'min:2000', 'max:2100'],
            'month' => ['required', 'integer', 'min:1', 'max:12'],
        ]);

        try {
            $payroll = $this->service->generate($request->user()->company, $data['year'], $data['month'], $request->user()->id);
        } catch (\RuntimeException $e) {
            return ApiResponse::error($e->getMessage(), 422);
        }

        return ApiResponse::success($payroll->load('items.employee'), 'Payroll generated.');
    }

    public function show(Request $request, Payroll $payroll)
    {
        if (! $request->user()->can('payroll.view')) {
            return ApiResponse::forbidden();
        }
        return ApiResponse::success($payroll->load('items.employee'));
    }

    public function approve(Request $request, Payroll $payroll)
    {
        if (! $request->user()->can('payroll.approve')) {
            return ApiResponse::forbidden();
        }
        if ($payroll->status !== 'generated') {
            return ApiResponse::error('Only a generated payroll can be approved.', 422);
        }

        $payroll->update([
            'status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return ApiResponse::success($payroll, 'Payroll approved.');
    }

    public function lock(Request $request, Payroll $payroll)
    {
        if (! $request->user()->can('payroll.approve')) {
            return ApiResponse::forbidden();
        }
        if (! in_array($payroll->status, ['approved'], true)) {
            return ApiResponse::error('Only an approved payroll can be locked.', 422);
        }

        $payroll->update(['status' => 'locked', 'locked_at' => now()]);
        return ApiResponse::success($payroll, 'Payroll locked.');
    }

    /** Current employee's payslips. */
    public function myPayslips(Request $request)
    {
        $employee = $request->user()->employee;
        if (! $employee) {
            return ApiResponse::error('No employee profile linked to your account.', 422);
        }

        $items = PayrollItem::with('payroll')
            ->where('employee_id', $employee->id)
            ->whereHas('payroll', fn ($q) => $q->whereIn('status', ['approved', 'locked', 'paid']))
            ->latest()
            ->paginate($this->perPage($request));

        return ApiResponse::success($items, 'Payslips.');
    }

    /** Download a payslip PDF. Employees may only fetch their own. */
    public function payslip(Request $request, PayrollItem $item)
    {
        $user = $request->user();
        $isOwner = $user->employee && $user->employee->id === $item->employee_id;

        if (! $isOwner && ! $user->can('payroll.view')) {
            return ApiResponse::forbidden();
        }

        $item->load('employee.department', 'employee.designation', 'payroll', 'company');

        $pdf = Pdf::loadView('payslips.payslip', [
            'item'     => $item,
            'employee' => $item->employee,
            'payroll'  => $item->payroll,
            'company'  => $item->company,
            'breakdown' => $item->breakdown ?? [],
        ])->setPaper('a4');

        $filename = 'payslip-' . $item->employee->employee_code . '-' . $item->payroll->year . sprintf('%02d', $item->payroll->month) . '.pdf';

        return $pdf->download($filename);
    }
}
