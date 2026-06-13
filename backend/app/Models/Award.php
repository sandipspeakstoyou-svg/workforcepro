<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Award extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'employee_id', 'type', 'title', 'description',
        'award_date', 'reward_value', 'issued_by',
    ];

    protected $casts = [
        'award_date'   => 'date',
        'reward_value' => 'decimal:2',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function issuer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_by');
    }
}
