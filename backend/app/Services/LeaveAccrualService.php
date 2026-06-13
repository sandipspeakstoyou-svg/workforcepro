<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\Holiday;
use App\Models\LeaveBalance;
use App\Models\LeaveType;
use Carbon\Carbon;

/**
 * Monthly leave accrual + compensatory-off crediting.
 * - accrue(): credits one month's quota the first time an employee is seen
 *   in a new month (idempotent via leave_balances.last_accrued_month).
 * - creditCompOff(): adds a comp-off when an employee works on a holiday/Sunday.
 */
class LeaveAccrualService
{
    /** Credit monthly accrual for the current month if not already done. */
    public function accrue(Employee $employee): void
    {
        $tz = $employee->company->timezone ?? 'Asia/Kolkata';
        $now = now($tz);
        $year = $now->year;
        $month = $now->format('Y-m');

        $types = LeaveType::where('company_id', $employee->company_id)
            ->where('is_active', true)
            ->where('annual_quota', '>', 0)
            ->get();

        foreach ($types as $type) {
            $balance = LeaveBalance::firstOrCreate(
                ['company_id' => $employee->company_id, 'employee_id' => $employee->id, 'leave_type_id' => $type->id, 'year' => $year],
                ['allocated' => 0, 'used' => 0, 'pending' => 0]
            );

            if ($balance->last_accrued_month !== $month) {
                $monthly = round(((float) $type->annual_quota) / 12, 2);
                $balance->allocated = round($balance->allocated + $monthly, 2);
                $balance->last_accrued_month = $month;
                $balance->save();
            }
        }
    }

    /** Ensure a "Compensatory Off" leave type exists for the company. */
    public function compOffType(int $companyId): LeaveType
    {
        return LeaveType::firstOrCreate(
            ['company_id' => $companyId, 'code' => 'COMP'],
            ['name' => 'Compensatory Off', 'annual_quota' => 0, 'is_paid' => true, 'carry_forward' => true, 'is_active' => true]
        );
    }

    /** Is the given date a weekend (Sunday) or an active public holiday? */
    public function isHolidayOrWeekend(int $companyId, Carbon $date): bool
    {
        if ($date->dayOfWeek === Carbon::SUNDAY) {
            return true;
        }
        return Holiday::where('company_id', $companyId)
            ->whereDate('date', $date->toDateString())
            ->where('is_active', true)
            ->where('type', 'public')
            ->exists();
    }

    /** Credit one compensatory-off day to the employee. */
    public function creditCompOff(Employee $employee, Carbon $date): void
    {
        $type = $this->compOffType($employee->company_id);
        $balance = LeaveBalance::firstOrCreate(
            ['company_id' => $employee->company_id, 'employee_id' => $employee->id, 'leave_type_id' => $type->id, 'year' => $date->year],
            ['allocated' => 0, 'used' => 0, 'pending' => 0]
        );
        $balance->allocated = round($balance->allocated + 1, 2);
        $balance->save();
    }
}
