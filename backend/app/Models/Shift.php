<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class Shift extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'name', 'start_time', 'end_time', 'grace_minutes',
        'half_day_minutes', 'full_day_minutes', 'is_default', 'is_active',
    ];

    protected $casts = [
        'grace_minutes'    => 'integer',
        'half_day_minutes' => 'integer',
        'full_day_minutes' => 'integer',
        'is_default'       => 'boolean',
        'is_active'        => 'boolean',
    ];
}
