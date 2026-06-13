<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalaryStructure extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'employee_id', 'ctc', 'gross_monthly',
        'effective_from', 'is_active',
    ];

    protected $casts = [
        'ctc'            => 'decimal:2',
        'gross_monthly'  => 'decimal:2',
        'effective_from' => 'date',
        'is_active'      => 'boolean',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function components(): HasMany
    {
        return $this->hasMany(SalaryComponent::class);
    }
}
