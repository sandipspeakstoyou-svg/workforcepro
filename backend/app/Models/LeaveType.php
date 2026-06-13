<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LeaveType extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'name', 'code', 'annual_quota', 'is_paid',
        'carry_forward', 'max_carry_forward', 'is_active',
    ];

    protected $casts = [
        'annual_quota'      => 'decimal:2',
        'is_paid'           => 'boolean',
        'carry_forward'     => 'boolean',
        'max_carry_forward' => 'decimal:2',
        'is_active'         => 'boolean',
    ];

    public function leaves(): HasMany
    {
        return $this->hasMany(Leave::class);
    }

    public function balances(): HasMany
    {
        return $this->hasMany(LeaveBalance::class);
    }
}
