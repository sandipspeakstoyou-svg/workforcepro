<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class EsicSetting extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'employee_percentage', 'employer_percentage',
        'eligibility_limit', 'is_active',
    ];

    protected $casts = [
        'employee_percentage' => 'decimal:2',
        'employer_percentage' => 'decimal:2',
        'eligibility_limit'   => 'decimal:2',
        'is_active'           => 'boolean',
    ];
}
