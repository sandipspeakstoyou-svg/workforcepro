<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class PfSetting extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'employee_contribution', 'employer_contribution',
        'eps_percentage', 'wage_ceiling', 'cap_on_ceiling', 'is_active',
    ];

    protected $casts = [
        'employee_contribution' => 'decimal:2',
        'employer_contribution' => 'decimal:2',
        'eps_percentage'        => 'decimal:2',
        'wage_ceiling'          => 'decimal:2',
        'cap_on_ceiling'        => 'boolean',
        'is_active'             => 'boolean',
    ];
}
