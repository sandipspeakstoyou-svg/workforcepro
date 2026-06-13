<?php

namespace App\Reports;

class ReportRegistry
{
    /** @var array<string, class-string<ReportDefinition>> */
    protected array $reports = [
        'employees'  => EmployeeReport::class,
        'attendance' => AttendanceReport::class,
        'leave'      => LeaveReport::class,
        'payroll'    => PayrollReport::class,
        'pf'         => PfReport::class,
        'esic'       => EsicReport::class,
        'pt'         => PtReport::class,
        'sales'      => SalesReport::class,
    ];

    /** @return ReportDefinition[] */
    public function all(): array
    {
        return array_map(fn ($class) => new $class(), array_values($this->reports));
    }

    public function get(string $key): ?ReportDefinition
    {
        $class = $this->reports[$key] ?? null;
        return $class ? new $class() : null;
    }

    public function keys(): array
    {
        return array_keys($this->reports);
    }
}
