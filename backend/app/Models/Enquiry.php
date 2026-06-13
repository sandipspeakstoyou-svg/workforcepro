<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Enquiry extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'name', 'email', 'phone', 'company_name', 'subject', 'message',
        'source', 'is_lead', 'status', 'assigned_to', 'estimated_value',
        'next_follow_up_at', 'notes', 'converted_at', 'closed_at',
    ];

    protected $casts = [
        'is_lead'           => 'boolean',
        'estimated_value'   => 'decimal:2',
        'next_follow_up_at' => 'date',
        'converted_at'      => 'datetime',
        'closed_at'         => 'datetime',
    ];

    /** The 8-stage lead pipeline. */
    public const STATUSES = [
        'new', 'contacted', 'follow_up', 'qualified',
        'proposal_sent', 'negotiation', 'won', 'lost',
    ];

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(LeadActivity::class)->latest();
    }
}
