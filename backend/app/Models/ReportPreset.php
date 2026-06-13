<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReportPreset extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'user_id', 'report_key', 'name',
        'filters', 'columns', 'is_shared',
    ];

    protected $casts = [
        'filters'   => 'array',
        'columns'   => 'array',
        'is_shared' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
