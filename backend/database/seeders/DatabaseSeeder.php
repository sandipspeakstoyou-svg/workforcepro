<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            PlanSeeder::class,
        ]);

        // Platform Super Admin (company_id = null). Logs in with the reserved
        // platform code defined by SUPER_ADMIN_COMPANY_CODE (default: PLATFORM).
        $superAdmin = User::updateOrCreate(
            ['email' => 'sandip@admin.test', 'company_id' => null],
            [
                'name'      => 'Sandip Debnath',
                'mobile'    => '9123862657',
                'role'      => 'super_admin',
                'is_active' => true,
                'password'  => \Illuminate\Support\Facades\Hash::make('password'),
            ]
        );
        $superAdmin->syncRoles(['super_admin']);

        // Platform-level website enquiries (company_id = null) for the Super Admin CRM.
        foreach ([
            ['Anita Desai', 'anita@techcorp.in', '9811100001', 'TechCorp', 'Interested in HRMS for 200 employees'],
            ['Rajesh Kumar', 'rajesh@growthlabs.io', '9811100002', 'GrowthLabs', 'Need a demo of payroll + attendance'],
            ['Fatima Sheikh', 'fatima@nexaretail.com', '9811100003', 'Nexa Retail', 'Pricing for multi-branch setup'],
        ] as [$n, $e, $p, $cn, $msg]) {
            \App\Models\Enquiry::updateOrCreate(
                ['company_id' => null, 'email' => $e],
                ['name' => $n, 'phone' => $p, 'company_name' => $cn, 'subject' => 'Website Enquiry',
                 'message' => $msg, 'source' => 'website', 'status' => 'new', 'is_lead' => false]
            );
        }

        // Rich demo data: 3 companies, every role, every table populated.
        if (filter_var(env('SEED_DEMO', true), FILTER_VALIDATE_BOOL)) {
            $this->call(FullDemoSeeder::class);
        }
    }
}
