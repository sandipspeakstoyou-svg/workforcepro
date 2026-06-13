<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payroll extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'year', 'month', 'title', 'status',
        'total_gross', 'total_deductions', 'total_net', 'employee_count',
        'generated_by', 'approved_by', 'approved_at', 'locked_at',
    ];

    protected $casts = [
        'year'             => 'integer',
        'month'            => 'integer',
        'total_gross'      => 'decimal:2',
        'total_deductions' => 'decimal:2',
        'total_net'        => 'decimal:2',
        'employee_count'   => 'integer',
        'approved_at'      => 'datetime',
        'locked_at'        => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(PayrollItem::class);
    }

    public function generatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'generated_by');
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
