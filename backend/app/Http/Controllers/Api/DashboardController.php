<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\Leave;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    protected function tz(Request $request): string
    {
        return $request->user()->company->timezone ?? 'Asia/Kolkata';
    }

    /** Birthdays & work anniversaries (company-wise). */
    public function celebrations(Request $request)
    {
        $now = now($this->tz($request));
        $month = $now->month;
        $day = $now->day;

        $employees = Employee::where('status', 'active')
            ->select('id', 'first_name', 'last_name', 'dob', 'joining_date', 'photo', 'designation_id')
            ->with('designation:id,name')
            ->get();

        $map = fn (Employee $e) => [
            'id' => $e->id, 'name' => $e->full_name,
            'designation' => $e->designation->name ?? null,
            'date' => null, 'photo' => $e->photo,
        ];

        $birthdaysToday = []; $birthdaysMonth = []; $anniToday = []; $anniMonth = [];

        foreach ($employees as $e) {
            if ($e->dob && $e->dob->month === $month) {
                $row = $map($e); $row['date'] = $e->dob->format('M d');
                $birthdaysMonth[] = $row;
                if ($e->dob->day === $day) $birthdaysToday[] = $row;
            }
            if ($e->joining_date && $e->joining_date->month === $month && $e->joining_date->year < $now->year) {
                $years = $now->year - $e->joining_date->year;
                $row = $map($e); $row['date'] = $e->joining_date->format('M d'); $row['years'] = $years;
                $anniMonth[] = $row;
                if ($e->joining_date->day === $day) $anniToday[] = $row;
            }
        }

        return ApiResponse::success([
            'birthdays_today'      => $birthdaysToday,
            'birthdays_month'      => $birthdaysMonth,
            'anniversaries_today'  => $anniToday,
            'anniversaries_month'  => $anniMonth,
        ]);
    }

    /** Who's in office / WFH / field / on leave today. */
    public function attendanceBoard(Request $request)
    {
        $today = now($this->tz($request))->toDateString();

        $rows = Attendance::with('employee:id,first_name,last_name,photo')
            ->whereDate('date', $today)
            ->whereNotNull('check_in_at')
            ->get();

        $buckets = ['office' => [], 'work_from_home' => [], 'field_visit' => [], 'outside' => []];
        foreach ($rows as $a) {
            $type = $a->check_in_type ?: 'office';
            if (! isset($buckets[$type])) $buckets[$type] = [];
            $buckets[$type][] = [
                'id' => $a->employee?->id,
                'name' => $a->employee?->full_name,
                'photo' => $a->employee?->photo,
                'check_in' => $a->check_in_at?->format('H:i'),
            ];
        }

        // On approved leave today.
        $onLeave = Leave::with('employee:id,first_name,last_name,photo', 'leaveType:id,name')
            ->where('status', 'approved')
            ->whereDate('from_date', '<=', $today)
            ->whereDate('to_date', '>=', $today)
            ->get()
            ->map(fn (Leave $l) => [
                'id' => $l->employee?->id,
                'name' => $l->employee?->full_name,
                'photo' => $l->employee?->photo,
                'leave_type' => $l->leaveType->name ?? null,
            ]);

        return ApiResponse::success([
            'date'    => $today,
            'office'  => $buckets['office'],
            'wfh'     => $buckets['work_from_home'],
            'field'   => $buckets['field_visit'],
            'outside' => $buckets['outside'],
            'on_leave' => $onLeave,
            'counts'  => [
                'office'   => count($buckets['office']),
                'wfh'      => count($buckets['work_from_home']),
                'field'    => count($buckets['field_visit']),
                'outside'  => count($buckets['outside']),
                'on_leave' => $onLeave->count(),
            ],
        ]);
    }

    /** The current user's own attendance chart (last N days). */
    public function myAttendance(Request $request)
    {
        $employee = $request->user()->employee;
        if (! $employee) {
            return ApiResponse::success(['days' => [], 'summary' => null]);
        }

        $days = min((int) $request->query('days', 30), 90);
        $tz = $this->tz($request);
        $from = now($tz)->subDays($days - 1)->toDateString();

        $records = Attendance::where('employee_id', $employee->id)
            ->whereDate('date', '>=', $from)
            ->get(['date', 'status', 'worked_minutes', 'check_in_type'])
            ->keyBy(fn ($a) => $a->date->toDateString());

        $series = [];
        $present = 0; $totalMinutes = 0;
        for ($i = $days - 1; $i >= 0; $i--) {
            $d = now($tz)->subDays($i)->toDateString();
            $rec = $records->get($d);
            $status = $rec->status ?? 'absent';
            if (in_array($status, ['present', 'half_day'], true)) $present++;
            $totalMinutes += $rec->worked_minutes ?? 0;
            $series[] = [
                'date' => $d,
                'status' => $status,
                'hours' => round(($rec->worked_minutes ?? 0) / 60, 1),
                'type' => $rec->check_in_type ?? null,
            ];
        }

        return ApiResponse::success([
            'days' => $series,
            'summary' => [
                'present_days'  => $present,
                'total_days'    => $days,
                'attendance_pct' => $days ? round($present / $days * 100, 1) : 0,
                'total_hours'   => round($totalMinutes / 60, 1),
            ],
        ]);
    }
}
