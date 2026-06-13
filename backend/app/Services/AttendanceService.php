<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Shift;
use Carbon\Carbon;

class AttendanceService
{
    public function __construct(
        protected GeoService $geo,
        protected LeaveAccrualService $accrual,
    ) {}

    protected function timezone(Employee $employee): string
    {
        return $employee->company->timezone ?? 'Asia/Kolkata';
    }

    protected function defaultShift(Employee $employee): ?Shift
    {
        return Shift::where('company_id', $employee->company_id)
            ->where('is_active', true)
            ->orderByDesc('is_default')
            ->first();
    }

    public function todayRecord(Employee $employee): ?Attendance
    {
        $today = now($this->timezone($employee))->toDateString();
        return Attendance::where('employee_id', $employee->id)->whereDate('date', $today)->first();
    }

    /**
     * Check in. Classifies the punch against the employee's branch geofence.
     * @throws \RuntimeException if already checked in today.
     */
    public function checkIn(Employee $employee, ?float $lat, ?float $lng, ?string $declaredType = null): Attendance
    {
        $tz = $this->timezone($employee);
        $today = now($tz)->toDateString();

        $existing = $this->todayRecord($employee);
        if ($existing && $existing->check_in_at) {
            throw new \RuntimeException('You have already checked in today.');
        }

        $shift = $this->defaultShift($employee);
        $branch = $employee->branch;
        $geo = GeoService::classify($branch, $lat, $lng, $declaredType);

        // Geofence enforcement: an OFFICE check-in must be physically at the office.
        // Work From Home / Field Visit are trusted remote types and bypass this.
        $isRemote = in_array($declaredType, ['work_from_home', 'field_visit'], true);
        $branchHasGeofence = $branch && $branch->latitude !== null && $branch->longitude !== null;

        if (! $isRemote && $branchHasGeofence) {
            if ($lat === null || $lng === null) {
                throw new \RuntimeException(
                    'Location access is required to check in at the office. Enable GPS, or check in as Work From Home / Field Visit.'
                );
            }
            if (! $geo['inside']) {
                $away = $geo['distance'] !== null ? " (~{$geo['distance']}m away)" : '';
                throw new \RuntimeException(
                    "You are outside your office location{$away} and cannot check in as Office. Move within the office area, or check in as Work From Home / Field Visit."
                );
            }
        }

        $now = now($tz);
        $isLate = false;
        if ($shift) {
            $shiftStart = Carbon::parse($today . ' ' . $shift->start_time, $tz)->addMinutes($shift->grace_minutes);
            $isLate = $now->greaterThan($shiftStart);
        }

        $attendance = $existing ?: new Attendance([
            'company_id'  => $employee->company_id,
            'employee_id' => $employee->id,
            'date'        => $today,
        ]);

        $attendance->fill([
            'shift_id'         => $shift?->id,
            'check_in_at'      => $now,
            'check_in_lat'     => $lat,
            'check_in_lng'     => $lng,
            'check_in_distance' => $geo['distance'],
            'check_in_type'    => $geo['type'],
            'status'           => 'present',
            'is_late'          => $isLate,
        ]);
        $attendance->save();

        // Working on a holiday or Sunday earns a compensatory off.
        if ($this->accrual->isHolidayOrWeekend($employee->company_id, $now->copy())) {
            $this->accrual->creditCompOff($employee, $now->copy());
            $attendance->notes = trim(($attendance->notes ? $attendance->notes . ' ' : '') . '[Comp-off credited]');
            $attendance->save();
        }

        return $attendance;
    }

    /**
     * Check out. Computes worked minutes and early-leaving flag.
     * @throws \RuntimeException if not checked in / already checked out.
     */
    public function checkOut(Employee $employee, ?float $lat, ?float $lng, ?string $declaredType = null): Attendance
    {
        $tz = $this->timezone($employee);
        $attendance = $this->todayRecord($employee);

        if (! $attendance || ! $attendance->check_in_at) {
            throw new \RuntimeException('You have not checked in today.');
        }
        if ($attendance->check_out_at) {
            throw new \RuntimeException('You have already checked out today.');
        }

        $branch = $employee->branch;
        $geo = GeoService::classify($branch, $lat, $lng, $declaredType);
        $now = now($tz);

        $workedMinutes = $attendance->check_in_at->diffInMinutes($now);

        $shift = $attendance->shift_id ? Shift::find($attendance->shift_id) : $this->defaultShift($employee);
        $isEarly = false;
        $status = 'present';
        if ($shift) {
            $shiftEnd = Carbon::parse($attendance->date->toDateString() . ' ' . $shift->end_time, $tz);
            $isEarly = $now->lessThan($shiftEnd);
            if ($workedMinutes < $shift->half_day_minutes) {
                $status = 'half_day';
            } elseif ($workedMinutes < $shift->full_day_minutes) {
                $status = 'half_day';
            }
        }

        $attendance->fill([
            'check_out_at'      => $now,
            'check_out_lat'     => $lat,
            'check_out_lng'     => $lng,
            'check_out_distance' => $geo['distance'],
            'check_out_type'    => $geo['type'],
            'worked_minutes'    => $workedMinutes,
            'is_early_leaving'  => $isEarly,
            'status'            => $status,
        ]);
        $attendance->save();

        return $attendance;
    }
}
