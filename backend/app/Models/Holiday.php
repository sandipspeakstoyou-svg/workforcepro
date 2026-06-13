<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

class Holiday extends Model
{
    use BelongsToCompany;

    protected $fillable = ['company_id', 'date', 'name', 'type', 'is_active'];

    protected $casts = [
        'date'      => 'date',
        'is_active' => 'boolean',
    ];
}
