<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\Leave;
use App\Models\LeaveBalance;
use App\Models\LeaveType;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class LeaveService
{
    /**
     * Inclusive day count between two dates. A half-day request always counts as 0.5.
     */
    public function daysBetween($from, $to, bool $halfDay): float
    {
        if ($halfDay) {
            return 0.5;
        }

        $start = Carbon::parse($from)->startOfDay();
        $end   = Carbon::parse($to)->startOfDay();

        return (float) ($start->diffInDays($end) + 1);
    }

    /**
     * Fetch (or create) the leave balance row for an employee/type/year,
     * seeding the allocation from the leave type's annual quota.
     */
    public function balanceFor(Employee $employee, int $leaveTypeId, int $year): LeaveBalance
    {
        $leaveType = LeaveType::findOrFail($leaveTypeId);

        return LeaveBalance::firstOrCreate(
            [
                'employee_id'   => $employee->id,
                'leave_type_id' => $leaveTypeId,
                'year'          => $year,
            ],
            [
                'company_id' => $employee->company_id,
                'allocated'  => $leaveType->annual_quota,
                'used'       => 0,
                'pending'    => 0,
            ]
        );
    }

    /**
     * Apply for leave: compute days, ensure sufficient balance, create the
     * pending request and reserve the balance.
     */
    public function apply(Employee $employee, array $data): Leave
    {
        $halfDay = (bool) ($data['is_half_day'] ?? false);
        $days    = $this->daysBetween($data['from_date'], $data['to_date'], $halfDay);
        $year    = Carbon::parse($data['from_date'])->year;

        return DB::transaction(function () use ($employee, $data, $halfDay, $days, $year) {
            $balance = $this->balanceFor($employee, (int) $data['leave_type_id'], $year);

            $available = (float) $balance->allocated - (float) $balance->used - (float) $balance->pending;
            if ($available < $days) {
                throw new RuntimeException("Insufficient leave balance. Available: {$available}, requested: {$days}.");
            }

            $leave = Leave::create([
                'company_id'    => $employee->company_id,
                'employee_id'   => $employee->id,
                'leave_type_id' => (int) $data['leave_type_id'],
                'from_date'     => $data['from_date'],
                'to_date'       => $data['to_date'],
                'is_half_day'   => $halfDay,
                'days'          => $days,
                'reason'        => $data['reason'] ?? null,
                'status'        => 'pending',
            ]);

            $balance->increment('pending', $days);

            return $leave;
        });
    }

    /**
     * Approve a pending leave: mark approved and move the reserved days from
     * pending to used.
     */
    public function approve(Leave $leave, int $approverUserId): Leave
    {
        return DB::transaction(function () use ($leave, $approverUserId) {
            $days = (float) $leave->days;
            $year = Carbon::parse($leave->from_date)->year;
            $balance = $this->balanceFor($leave->employee, (int) $leave->leave_type_id, $year);

            $balance->decrement('pending', $days);
            $balance->increment('used', $days);

            $leave->update([
                'status'           => 'approved',
                'approved_by'      => $approverUserId,
                'approved_at'      => now(),
                'rejection_reason' => null,
            ]);

            return $leave;
        });
    }

    /**
     * Reject a pending leave: mark rejected and release the reserved pending days.
     */
    public function reject(Leave $leave, int $approverUserId, ?string $reason): Leave
    {
        return DB::transaction(function () use ($leave, $approverUserId, $reason) {
            $days = (float) $leave->days;
            $year = Carbon::parse($leave->from_date)->year;
            $balance = $this->balanceFor($leave->employee, (int) $leave->leave_type_id, $year);

            $balance->decrement('pending', $days);

            $leave->update([
                'status'           => 'rejected',
                'approved_by'      => $approverUserId,
                'approved_at'      => now(),
                'rejection_reason' => $reason,
            ]);

            return $leave;
        });
    }

    /**
     * Cancel a leave that is still pending or already approved, restoring the
     * appropriate portion of the balance.
     */
    public function cancel(Leave $leave): Leave
    {
        if (! in_array($leave->status, ['pending', 'approved'], true)) {
            throw new RuntimeException('Only pending or approved leaves can be cancelled.');
        }

        return DB::transaction(function () use ($leave) {
            $days = (float) $leave->days;
            $year = Carbon::parse($leave->from_date)->year;
            $balance = $this->balanceFor($leave->employee, (int) $leave->leave_type_id, $year);

            if ($leave->status === 'pending') {
                $balance->decrement('pending', $days);
            } else { // approved
                $balance->decrement('used', $days);
            }

            $leave->update(['status' => 'cancelled']);

            return $leave;
        });
    }
}
