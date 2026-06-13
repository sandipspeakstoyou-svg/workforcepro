<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class PtSlab extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'state', 'min_amount', 'max_amount',
        'tax_amount', 'gender', 'is_active',
    ];

    protected $casts = [
        'min_amount' => 'decimal:2',
        'max_amount' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'is_active'  => 'boolean',
    ];
}
