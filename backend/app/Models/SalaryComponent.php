<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalaryComponent extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'salary_structure_id', 'name', 'type', 'calculation',
        'value', 'is_taxable', 'sort_order',
    ];

    protected $casts = [
        'value'      => 'decimal:2',
        'is_taxable' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function salaryStructure(): BelongsTo
    {
        return $this->belongsTo(SalaryStructure::class);
    }
}
