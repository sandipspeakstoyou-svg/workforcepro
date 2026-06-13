<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'employee_id', 'shift_id', 'date',
        'check_in_at', 'check_in_lat', 'check_in_lng', 'check_in_distance', 'check_in_type',
        'check_out_at', 'check_out_lat', 'check_out_lng', 'check_out_distance', 'check_out_type',
        'worked_minutes', 'status', 'is_late', 'is_early_leaving',
        'is_manual', 'regularization_status', 'regularization_reason', 'approved_by',
        'notes',
    ];

    protected $casts = [
        'date'               => 'date',
        'check_in_at'        => 'datetime',
        'check_in_lat'       => 'decimal:7',
        'check_in_lng'       => 'decimal:7',
        'check_in_distance'  => 'integer',
        'check_out_at'       => 'datetime',
        'check_out_lat'      => 'decimal:7',
        'check_out_lng'      => 'decimal:7',
        'check_out_distance' => 'integer',
        'worked_minutes'     => 'integer',
        'is_late'            => 'boolean',
        'is_early_leaving'   => 'boolean',
        'is_manual'          => 'boolean',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(Shift::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
