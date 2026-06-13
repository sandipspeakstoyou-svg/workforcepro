<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    /** Modules that expose standard CRUD-style abilities. */
    protected array $modules = [
        'employees', 'attendance', 'leave', 'payroll', 'pf', 'esic', 'pt',
        'projects', 'tasks', 'daily_updates', 'productivity', 'documents',
        'announcements', 'reports', 'settings', 'branches', 'departments',
        'designations', 'billing', 'crm',
    ];

    protected array $abilities = ['view', 'create', 'update', 'delete', 'approve', 'export'];

    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $all = [];
        foreach ($this->modules as $module) {
            foreach ($this->abilities as $ability) {
                $name = "{$module}.{$ability}";
                Permission::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
                $all[] = $name;
            }
        }

        // Roles
        $superAdmin   = Role::firstOrCreate(['name' => 'super_admin', 'guard_name' => 'web']);
        $companyAdmin = Role::firstOrCreate(['name' => 'company_admin', 'guard_name' => 'web']);
        $hrManager    = Role::firstOrCreate(['name' => 'hr_manager', 'guard_name' => 'web']);
        $accounts     = Role::firstOrCreate(['name' => 'accounts', 'guard_name' => 'web']);
        $marketing    = Role::firstOrCreate(['name' => 'marketing', 'guard_name' => 'web']);
        $developer    = Role::firstOrCreate(['name' => 'developer', 'guard_name' => 'web']);
        $teamLead     = Role::firstOrCreate(['name' => 'team_lead', 'guard_name' => 'web']);
        $coordinator  = Role::firstOrCreate(['name' => 'coordinator', 'guard_name' => 'web']);
        $manager      = Role::firstOrCreate(['name' => 'manager', 'guard_name' => 'web']);
        $employee     = Role::firstOrCreate(['name' => 'employee', 'guard_name' => 'web']);

        // Self-service permissions every working role gets (attendance, leave, own tasks/updates).
        $selfService = [
            'attendance.view', 'attendance.create',
            'leave.view', 'leave.create',
            'daily_updates.view', 'daily_updates.create',
            'documents.view', 'announcements.view', 'productivity.view',
        ];

        // Company admin: everything within the tenant.
        $companyAdmin->syncPermissions($all);

        // HR Manager: people + payroll + statutory + reports.
        $hrManager->syncPermissions(array_merge($this->forModules([
            'employees', 'attendance', 'leave', 'payroll', 'pf', 'esic', 'pt',
            'documents', 'announcements', 'reports', 'departments', 'designations', 'branches',
        ]), ['crm.view', 'projects.view', 'projects.update', 'tasks.view']));

        // Accounts: payroll, statutory, billing + reports (read-heavy on people).
        $accounts->syncPermissions(array_merge($this->forModules([
            'payroll', 'pf', 'esic', 'pt', 'billing', 'reports',
        ]), ['employees.view', 'employees.export', 'crm.view', 'attendance.view'], $selfService));

        // Marketing: full CRM (enquiries + leads) + own daily report + reports.
        $marketing->syncPermissions(array_merge($this->forModules(['crm']), [
            'reports.view', 'reports.export',
        ], $selfService));

        // Developer: project/task delivery + own daily updates (engineer).
        $developer->syncPermissions(array_merge([
            'projects.view', 'tasks.view', 'tasks.create', 'tasks.update',
        ], $selfService));

        // Team Lead: leads a team — projects/tasks/daily-updates oversight,
        // team attendance & leave approvals, productivity & reports.
        $teamLead->syncPermissions(array_merge(
            $this->forModules(['projects', 'tasks', 'daily_updates', 'productivity']),
            ['attendance.view', 'attendance.approve', 'leave.view', 'leave.approve',
             'reports.view', 'reports.export', 'employees.view'],
            $selfService
        ));

        // Coordinator: projects/tasks/daily updates oversight.
        $coordinator->syncPermissions(array_merge(
            $this->forModules(['projects', 'tasks', 'daily_updates', 'productivity', 'reports']),
            ['attendance.view', 'leave.view'], $selfService
        ));

        // Manager: approvals across team modules.
        $manager->syncPermissions(array_merge(
            $this->forModules(['projects', 'tasks', 'daily_updates', 'productivity']),
            ['attendance.view', 'attendance.approve', 'leave.view', 'leave.approve', 'reports.view', 'reports.export'],
            $selfService
        ));

        // Employee: self-service (mostly view + create own).
        $employee->syncPermissions(array_merge($selfService, ['tasks.view', 'tasks.update']));
    }

    protected function forModules(array $modules): array
    {
        $perms = [];
        foreach ($modules as $m) {
            foreach ($this->abilities as $a) {
                $perms[] = "{$m}.{$a}";
            }
        }
        return $perms;
    }
}
