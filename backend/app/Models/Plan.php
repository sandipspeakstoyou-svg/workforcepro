<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Plan extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name', 'slug', 'description', 'monthly_price', 'yearly_price',
        'employee_limit', 'branch_limit', 'storage_limit_mb',
        'payroll_enabled', 'attendance_enabled', 'leave_enabled',
        'pf_enabled', 'esic_enabled', 'pt_enabled',
        'project_management_enabled', 'daily_updates_enabled', 'productivity_tracking_enabled',
        'trial_days', 'is_active', 'sort_order',
    ];

    protected $casts = [
        'monthly_price' => 'decimal:2',
        'yearly_price'  => 'decimal:2',
        'employee_limit' => 'integer',
        'branch_limit'   => 'integer',
        'storage_limit_mb' => 'integer',
        'payroll_enabled' => 'boolean',
        'attendance_enabled' => 'boolean',
        'leave_enabled' => 'boolean',
        'pf_enabled' => 'boolean',
        'esic_enabled' => 'boolean',
        'pt_enabled' => 'boolean',
        'project_management_enabled' => 'boolean',
        'daily_updates_enabled' => 'boolean',
        'productivity_tracking_enabled' => 'boolean',
        'trial_days' => 'integer',
        'is_active' => 'boolean',
    ];

    /** Map of plan feature flag columns to the feature key used by middleware. */
    public const FEATURES = [
        'payroll'      => 'payroll_enabled',
        'attendance'   => 'attendance_enabled',
        'leave'        => 'leave_enabled',
        'pf'           => 'pf_enabled',
        'esic'         => 'esic_enabled',
        'pt'           => 'pt_enabled',
        'projects'     => 'project_management_enabled',
        'daily_updates' => 'daily_updates_enabled',
        'productivity' => 'productivity_tracking_enabled',
    ];

    public function subscriptions()
    {
        return $this->hasMany(Subscription::class);
    }
}
