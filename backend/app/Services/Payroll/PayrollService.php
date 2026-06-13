<?php

namespace App\Services\Payroll;

use App\Models\Attendance;
use App\Models\Company;
use App\Models\Employee;
use App\Models\Payroll;
use App\Models\PayrollItem;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Payroll generation engine. Builds a payroll run for a company + month:
 * resolves each employee's salary structure, prorates by attendance (LOP),
 * computes statutory deductions, and persists payroll_items + payslip breakdown.
 */
class PayrollService
{
    public function __construct(protected StatutoryCalculator $statutory) {}

    /** Generate (or regenerate while draft) a payroll run. */
    public function generate(Company $company, int $year, int $month, ?int $generatedBy = null): Payroll
    {
        return DB::transaction(function () use ($company, $year, $month, $generatedBy) {
            $payroll = Payroll::firstOrNew([
                'company_id' => $company->id,
                'year'       => $year,
                'month'      => $month,
            ]);

            if ($payroll->exists && in_array($payroll->status, ['locked', 'paid'], true)) {
                throw new \RuntimeException('This payroll period is locked and cannot be regenerated.');
            }

            $payroll->title ??= Carbon::create($year, $month, 1)->format('F Y') . ' Payroll';
            $payroll->status = 'generated';
            $payroll->generated_by = $generatedBy;
            $payroll->save();

            // Clear previous draft items.
            PayrollItem::where('payroll_id', $payroll->id)->delete();

            $employees = Employee::with('salaryStructure.components', 'branch')
                ->where('status', 'active')
                ->get();

            $expectedDays = $this->expectedWorkingDays($year, $month);
            $totalGross = $totalDeductions = $totalNet = 0;
            $count = 0;

            foreach ($employees as $employee) {
                $item = $this->buildItem($company, $employee, $payroll, $year, $month, $expectedDays);
                if (! $item) {
                    continue;
                }
                $totalGross += $item->total_earnings;
                $totalDeductions += $item->total_deductions;
                $totalNet += $item->net_pay;
                $count++;
            }

            $payroll->update([
                'total_gross'      => round($totalGross, 2),
                'total_deductions' => round($totalDeductions, 2),
                'total_net'        => round($totalNet, 2),
                'employee_count'   => $count,
            ]);

            return $payroll->fresh('items');
        });
    }

    protected function buildItem(Company $company, Employee $employee, Payroll $payroll, int $year, int $month, int $expectedDays): ?PayrollItem
    {
        $structure = $employee->salaryStructure;
        if (! $structure) {
            return null; // no salary defined → skip
        }

        // Resolve earnings/deductions from components.
        $earnings = [];
        $deductionLines = [];
        $grossMonthly = (float) ($structure->gross_monthly ?: 0);
        $basic = 0.0;

        foreach ($structure->components as $c) {
            $amount = $this->componentAmount($c, $grossMonthly, $basic);
            if ($c->type === 'earning') {
                $earnings[] = ['name' => $c->name, 'amount' => $amount];
                if (stripos($c->name, 'basic') !== false) {
                    $basic = $amount;
                }
            } else {
                $deductionLines[] = ['name' => $c->name, 'amount' => $amount];
            }
        }

        // Fallbacks when no explicit components.
        if ($grossMonthly <= 0) {
            $grossMonthly = array_sum(array_column($earnings, 'amount'));
        }
        if ($grossMonthly <= 0) {
            $grossMonthly = (float) ($structure->ctc ? $structure->ctc / 12 : 0);
            if ($grossMonthly > 0 && empty($earnings)) {
                $earnings[] = ['name' => 'Gross', 'amount' => round($grossMonthly, 2)];
            }
        }
        if ($basic <= 0) {
            $basic = round($grossMonthly * 0.5, 2); // default Basic = 50% of gross
        }

        // Attendance + leave + holiday aware proration. Unpaid leave and
        // unexplained absences become LOP automatically; paid leave, paid
        // holidays and weekends do not reduce pay.
        $calc = $this->computeDays($company, $employee, $year, $month);
        $expectedDays = $calc['expected'];
        $paidDays = $calc['paid'];
        $lopDays = $calc['lop'];
        $factor = $expectedDays > 0 ? min(1, $paidDays / $expectedDays) : 1;

        $payableGross = round($grossMonthly * $factor, 2);
        $payableBasic = round($basic * $factor, 2);

        // Statutory deductions on payable amounts.
        $pf = $employee->pf_applicable ? $this->statutory->pf($company, $payableBasic) : ['employee' => 0, 'employer' => 0, 'eps' => 0];
        $esic = $employee->esic_applicable ? $this->statutory->esic($company, $payableGross) : ['employee' => 0, 'employer' => 0, 'applicable' => false];
        $state = $employee->branch?->state ?? null;
        $pt = $this->statutory->professionalTax($company, $payableGross, $state, $employee->gender);

        $otherDeductions = array_sum(array_column($deductionLines, 'amount'));

        $totalEarnings = $payableGross;
        $totalDeductions = round($pf['employee'] + $esic['employee'] + $pt + $otherDeductions, 2);
        $netPay = round($totalEarnings - $totalDeductions, 2);

        $breakdown = [
            'earnings'   => $this->prorate($earnings, $factor),
            'deductions' => array_merge(
                $pf['employee'] > 0 ? [['name' => 'PF (Employee)', 'amount' => $pf['employee']]] : [],
                $esic['employee'] > 0 ? [['name' => 'ESIC (Employee)', 'amount' => $esic['employee']]] : [],
                $pt > 0 ? [['name' => 'Professional Tax', 'amount' => $pt]] : [],
                $this->prorate($deductionLines, 1) // explicit deduction components are not prorated
            ),
            'employer_contributions' => [
                'pf_employer' => $pf['employer'],
                'eps'         => $pf['eps'],
                'esic_employer' => $esic['employer'],
            ],
            'attendance' => ['expected_days' => $expectedDays, 'paid_days' => $paidDays, 'lop_days' => $lopDays],
        ];

        return PayrollItem::updateOrCreate(
            ['payroll_id' => $payroll->id, 'employee_id' => $employee->id],
            [
                'company_id'       => $company->id,
                'gross'            => $payableGross,
                'basic'            => $payableBasic,
                'pf_employee'      => $pf['employee'],
                'pf_employer'      => $pf['employer'],
                'eps'              => $pf['eps'],
                'esic_employee'    => $esic['employee'],
                'esic_employer'    => $esic['employer'],
                'professional_tax' => $pt,
                'other_deductions' => $otherDeductions,
                'paid_days'        => (int) floor($paidDays),
                'lop_days'         => (int) ceil($lopDays),
                'total_earnings'   => $totalEarnings,
                'total_deductions' => $totalDeductions,
                'net_pay'          => $netPay,
                'breakdown'        => $breakdown,
            ]
        );
    }

    /**
     * Compute working / paid / LOP days for a month, considering attendance,
     * public holidays, weekends and approved paid/unpaid leave.
     * @return array{expected:int, paid:float, lop:float}
     */
    protected function computeDays(Company $company, Employee $employee, int $year, int $month): array
    {
        $daysInMonth = Carbon::create($year, $month, 1)->daysInMonth;

        $holidays = \App\Models\Holiday::where('company_id', $company->id)
            ->whereYear('date', $year)->whereMonth('date', $month)
            ->where('is_active', true)->where('type', 'public')
            ->get(['date'])
            ->mapWithKeys(fn ($h) => [$h->date->toDateString() => true]);

        $attendance = Attendance::where('employee_id', $employee->id)
            ->whereYear('date', $year)->whereMonth('date', $month)
            ->get(['date', 'status'])
            ->keyBy(fn ($a) => $a->date->toDateString());
        $hasAttendance = $attendance->isNotEmpty();

        // Map each approved-leave day in the month to paid/unpaid.
        $leaveMap = [];
        $monthStart = Carbon::create($year, $month, 1)->toDateString();
        $monthEnd = Carbon::create($year, $month, $daysInMonth)->toDateString();
        $leaves = \App\Models\Leave::with('leaveType:id,is_paid')
            ->where('employee_id', $employee->id)
            ->where('status', 'approved')
            ->whereDate('from_date', '<=', $monthEnd)
            ->whereDate('to_date', '>=', $monthStart)
            ->get();
        foreach ($leaves as $lv) {
            $c = Carbon::parse($lv->from_date);
            $end = Carbon::parse($lv->to_date);
            for (; $c->lte($end); $c->addDay()) {
                if ($c->year === $year && $c->month === $month) {
                    $leaveMap[$c->toDateString()] = (bool) ($lv->leaveType->is_paid ?? true);
                }
            }
        }

        $expected = 0;
        $paid = 0.0;
        for ($d = 1; $d <= $daysInMonth; $d++) {
            $date = Carbon::create($year, $month, $d);
            $ds = $date->toDateString();

            // Weekends & public holidays are paid non-working days.
            if ($date->dayOfWeek === Carbon::SUNDAY || $holidays->has($ds)) {
                continue;
            }
            $expected++;

            $att = $attendance->get($ds);
            if ($att && in_array($att->status, ['present', 'half_day'], true)) {
                $paid += $att->status === 'half_day' ? 0.5 : 1.0;
            } elseif (array_key_exists($ds, $leaveMap)) {
                $paid += $leaveMap[$ds] ? 1.0 : 0.0; // unpaid leave → LOP
            } elseif ($att && in_array($att->status, ['leave', 'holiday'], true)) {
                $paid += 1.0;
            } else {
                // No record: a tracked employee is absent (LOP); an untracked one is assumed present.
                $paid += $hasAttendance ? 0.0 : 1.0;
            }
        }

        return ['expected' => $expected, 'paid' => round($paid, 2), 'lop' => round(max(0, $expected - $paid), 2)];
    }

    protected function componentAmount($component, float $gross, float $basic): float
    {
        return match ($component->calculation) {
            'percentage_of_basic' => round($basic * ((float) $component->value) / 100, 2),
            'percentage_of_gross' => round($gross * ((float) $component->value) / 100, 2),
            default               => round((float) $component->value, 2),
        };
    }

    protected function prorate(array $lines, float $factor): array
    {
        return array_map(fn ($l) => ['name' => $l['name'], 'amount' => round($l['amount'] * $factor, 2)], $lines);
    }

    /** Expected working days = non-Sunday days in the month (configurable later). */
    protected function expectedWorkingDays(int $year, int $month): int
    {
        $days = Carbon::create($year, $month, 1)->daysInMonth;
        $count = 0;
        for ($d = 1; $d <= $days; $d++) {
            if (Carbon::create($year, $month, $d)->dayOfWeek !== Carbon::SUNDAY) {
                $count++;
            }
        }
        return $count;
    }

    /**
     * Paid days from attendance. present=1, half_day=0.5, leave=1 (paid).
     * If the employee has NO attendance rows for the month, assume fully present
     * (so demo/un-tracked staff still get paid) — this is a documented default.
     */
    protected function paidDays(Employee $employee, int $year, int $month, int $expectedDays): float
    {
        $rows = Attendance::where('employee_id', $employee->id)
            ->whereYear('date', $year)->whereMonth('date', $month)
            ->get(['status']);

        if ($rows->isEmpty()) {
            return $expectedDays;
        }

        $paid = 0.0;
        foreach ($rows as $r) {
            $paid += match ($r->status) {
                'present', 'leave', 'holiday' => 1.0,
                'half_day' => 0.5,
                default => 0.0,
            };
        }
        return min($paid, $expectedDays);
    }
}
