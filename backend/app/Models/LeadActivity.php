<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LeadActivity extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'enquiry_id', 'user_id', 'type', 'outcome',
        'note', 'from_status', 'to_status', 'next_follow_up_at',
    ];

    protected $casts = [
        'next_follow_up_at' => 'date',
    ];

    public function enquiry(): BelongsTo
    {
        return $this->belongsTo(Enquiry::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
