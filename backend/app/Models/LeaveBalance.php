<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LeaveBalance extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'employee_id', 'leave_type_id', 'year',
        'allocated', 'used', 'pending',
    ];

    protected $casts = [
        'year'      => 'integer',
        'allocated' => 'decimal:2',
        'used'      => 'decimal:2',
        'pending'   => 'decimal:2',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function leaveType(): BelongsTo
    {
        return $this->belongsTo(LeaveType::class);
    }
}
