<?php

namespace Database\Seeders;

use App\Models\Plan;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'name' => 'Starter', 'slug' => 'starter',
                'description' => 'Core HR, attendance & leave for small teams.',
                'monthly_price' => 999, 'yearly_price' => 9990,
                'employee_limit' => 25, 'branch_limit' => 1, 'storage_limit_mb' => 2048,
                'attendance_enabled' => true, 'leave_enabled' => true,
                'payroll_enabled' => false, 'pf_enabled' => false, 'esic_enabled' => false, 'pt_enabled' => false,
                'project_management_enabled' => false, 'daily_updates_enabled' => false, 'productivity_tracking_enabled' => false,
                'trial_days' => 14, 'sort_order' => 1,
            ],
            [
                'name' => 'Growth', 'slug' => 'growth',
                'description' => 'Adds payroll, statutory compliance & projects.',
                'monthly_price' => 2999, 'yearly_price' => 29990,
                'employee_limit' => 100, 'branch_limit' => 5, 'storage_limit_mb' => 10240,
                'attendance_enabled' => true, 'leave_enabled' => true,
                'payroll_enabled' => true, 'pf_enabled' => true, 'esic_enabled' => true, 'pt_enabled' => true,
                'project_management_enabled' => true, 'daily_updates_enabled' => true, 'productivity_tracking_enabled' => true,
                'trial_days' => 14, 'sort_order' => 2,
            ],
            [
                'name' => 'Enterprise', 'slug' => 'enterprise',
                'description' => 'Everything, with higher limits for large organisations.',
                'monthly_price' => 7999, 'yearly_price' => 79990,
                'employee_limit' => 1000, 'branch_limit' => 50, 'storage_limit_mb' => 102400,
                'attendance_enabled' => true, 'leave_enabled' => true,
                'payroll_enabled' => true, 'pf_enabled' => true, 'esic_enabled' => true, 'pt_enabled' => true,
                'project_management_enabled' => true, 'daily_updates_enabled' => true, 'productivity_tracking_enabled' => true,
                'trial_days' => 30, 'sort_order' => 3,
            ],
        ];

        foreach ($plans as $plan) {
            Plan::updateOrCreate(['slug' => $plan['slug']], $plan + ['is_active' => true]);
        }
    }
}
