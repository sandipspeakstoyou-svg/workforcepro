<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectPayment extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'project_id', 'title', 'amount', 'received_amount',
        'status', 'due_date', 'paid_at', 'note', 'recorded_by',
    ];

    protected $casts = [
        'amount'          => 'decimal:2',
        'received_amount' => 'decimal:2',
        'due_date'        => 'date',
        'paid_at'         => 'datetime',
    ];

    protected $appends = ['due_amount'];

    public function getDueAmountAttribute(): float
    {
        return round(max(0, (float) $this->amount - (float) $this->received_amount), 2);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
