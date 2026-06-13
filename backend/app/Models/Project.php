<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Project extends Model
{
    use BelongsToCompany, SoftDeletes;

    protected $fillable = [
        'company_id', 'name', 'code', 'client_name', 'description',
        'start_date', 'end_date', 'priority', 'status', 'progress',
        'project_manager_id', 'contract_value', 'payment_status',
    ];

    protected $casts = [
        'start_date'     => 'date',
        'end_date'       => 'date',
        'progress'       => 'integer',
        'contract_value' => 'decimal:2',
    ];

    public function payments(): HasMany
    {
        return $this->hasMany(ProjectPayment::class)->orderBy('due_date');
    }

    public function projectManager(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'project_manager_id');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(Employee::class, 'project_members')
            ->withPivot('role')
            ->withTimestamps();
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
}
