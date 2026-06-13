<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DailyUpdate extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'employee_id', 'project_id', 'task_id', 'date',
        'work_completed', 'hours_worked', 'challenges', 'blockers',
        'tomorrow_plan', 'attachments', 'status',
        'coordinator_id', 'coordinator_reviewed_at', 'coordinator_remarks',
        'manager_id', 'manager_approved_at', 'manager_remarks',
    ];

    protected $casts = [
        'date'                    => 'date',
        'hours_worked'            => 'decimal:2',
        'attachments'             => 'array',
        'coordinator_reviewed_at' => 'datetime',
        'manager_approved_at'     => 'datetime',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function coordinator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'coordinator_id');
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_id');
    }
}
