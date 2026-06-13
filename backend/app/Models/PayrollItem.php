<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayrollItem extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'payroll_id', 'employee_id',
        'gross', 'basic',
        'pf_employee', 'pf_employer', 'eps', 'esic_employee', 'esic_employer',
        'professional_tax', 'tds', 'other_deductions',
        'paid_days', 'lop_days',
        'total_earnings', 'total_deductions', 'net_pay',
        'breakdown', 'payslip_path',
    ];

    protected $casts = [
        'gross'            => 'decimal:2',
        'basic'            => 'decimal:2',
        'pf_employee'      => 'decimal:2',
        'pf_employer'      => 'decimal:2',
        'eps'              => 'decimal:2',
        'esic_employee'    => 'decimal:2',
        'esic_employer'    => 'decimal:2',
        'professional_tax' => 'decimal:2',
        'tds'              => 'decimal:2',
        'other_deductions' => 'decimal:2',
        'paid_days'        => 'integer',
        'lop_days'         => 'integer',
        'total_earnings'   => 'decimal:2',
        'total_deductions' => 'decimal:2',
        'net_pay'          => 'decimal:2',
        'breakdown'        => 'array',
    ];

    public function payroll(): BelongsTo
    {
        return $this->belongsTo(Payroll::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
