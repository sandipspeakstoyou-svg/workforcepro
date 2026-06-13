<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Company;
use App\Models\Department;
use App\Models\Designation;
use App\Models\Employee;
use App\Models\Enquiry;
use App\Models\EsicSetting;
use App\Models\LeaveType;
use App\Models\PfSetting;
use App\Models\Plan;
use App\Models\Shift;
use App\Models\Subscription;
use App\Models\User;
use App\Support\TenantContext;
use Illuminate\Database\Seeder;

class DemoCompanySeeder extends Seeder
{
    public function run(): void
    {
        $company = Company::updateOrCreate(
            ['company_code' => 'DEMO12345'],
            [
                'name' => 'Acme Technologies Pvt Ltd',
                'contact_person' => 'Ravi Sharma',
                'mobile' => '9876500000', 'email' => 'admin@acme.test',
                'address' => 'Hinjewadi Phase 2, Pune, Maharashtra',
                'gst_number' => '27ABCDE1234F1Z5', 'industry' => 'Information Technology',
                'employee_strength' => 50, 'latitude' => 18.5912700, 'longitude' => 73.7389800,
                'status' => 'active',
            ]
        );

        TenantContext::set($company->id);

        // Active subscription on Growth plan (full features) for demoing everything.
        $plan = Plan::where('slug', 'growth')->first() ?? Plan::first();
        if ($plan) {
            Subscription::where('company_id', $company->id)->update(['status' => 'expired']);
            Subscription::create([
                'company_id' => $company->id, 'plan_id' => $plan->id,
                'billing_cycle' => 'yearly', 'status' => 'active', 'amount' => $plan->yearly_price,
                'starts_at' => now(), 'ends_at' => now()->addYear(),
            ]);
        }

        $branch = Branch::updateOrCreate(
            ['company_id' => $company->id, 'name' => 'Pune HQ'],
            [
                'code' => 'PUN', 'address' => 'Hinjewadi Phase 2', 'city' => 'Pune',
                'state' => 'Maharashtra', 'pincode' => '411057',
                'latitude' => 18.5912700, 'longitude' => 73.7389800,
                'attendance_radius' => 200, 'is_active' => true,
            ]
        );

        $engineering = Department::updateOrCreate(
            ['company_id' => $company->id, 'name' => 'Engineering'],
            ['branch_id' => $branch->id, 'code' => 'ENG', 'is_active' => true]
        );
        $hr = Department::updateOrCreate(
            ['company_id' => $company->id, 'name' => 'Human Resources'],
            ['branch_id' => $branch->id, 'code' => 'HR', 'is_active' => true]
        );

        $sde = Designation::updateOrCreate(
            ['company_id' => $company->id, 'name' => 'Software Engineer'],
            ['department_id' => $engineering->id, 'is_active' => true]
        );
        $lead = Designation::updateOrCreate(
            ['company_id' => $company->id, 'name' => 'Team Lead'],
            ['department_id' => $engineering->id, 'is_active' => true]
        );

        Shift::updateOrCreate(
            ['company_id' => $company->id, 'name' => 'General'],
            ['is_default' => true, 'is_active' => true]
        );

        // Statutory defaults
        PfSetting::updateOrCreate(['company_id' => $company->id], []);
        EsicSetting::updateOrCreate(['company_id' => $company->id], []);

        // Leave types
        foreach ([
            ['Casual Leave', 'CL', 12], ['Sick Leave', 'SL', 8], ['Earned Leave', 'EL', 15],
        ] as [$name, $code, $quota]) {
            LeaveType::updateOrCreate(
                ['company_id' => $company->id, 'code' => $code],
                ['name' => $name, 'annual_quota' => $quota, 'is_paid' => true, 'is_active' => true]
            );
        }

        // Company admin user
        $admin = User::updateOrCreate(
            ['company_id' => $company->id, 'email' => 'admin@acme.test'],
            ['name' => 'Ravi Sharma', 'mobile' => '9876500000', 'role' => 'company_admin', 'is_active' => true]
        );
        $admin->syncRoles(['company_admin']);

        // A manager + a few employees with linked user accounts
        $managerUser = User::updateOrCreate(
            ['company_id' => $company->id, 'email' => 'manager@acme.test'],
            ['name' => 'Priya Nair', 'mobile' => '9876500001', 'role' => 'manager', 'is_active' => true]
        );
        $managerUser->syncRoles(['manager']);

        $manager = Employee::updateOrCreate(
            ['company_id' => $company->id, 'employee_code' => 'ACM001'],
            [
                'user_id' => $managerUser->id, 'first_name' => 'Priya', 'last_name' => 'Nair',
                'email' => 'manager@acme.test', 'mobile' => '9876500001', 'gender' => 'female',
                'joining_date' => now()->subYears(3), 'branch_id' => $branch->id,
                'department_id' => $engineering->id, 'designation_id' => $lead->id,
                'employment_type' => 'full_time', 'status' => 'active',
                'pf_applicable' => true, 'esic_applicable' => false,
            ]
        );

        foreach ([
            ['ACM002', 'Amit', 'Verma', 'amit@acme.test', '9876500002', 'male'],
            ['ACM003', 'Sneha', 'Kulkarni', 'sneha@acme.test', '9876500003', 'female'],
            ['ACM004', 'Rahul', 'Singh', 'rahul@acme.test', '9876500004', 'male'],
        ] as [$code, $fn, $ln, $email, $mobile, $gender]) {
            $u = User::updateOrCreate(
                ['company_id' => $company->id, 'email' => $email],
                ['name' => "$fn $ln", 'mobile' => $mobile, 'role' => 'employee', 'is_active' => true]
            );
            $u->syncRoles(['employee']);

            Employee::updateOrCreate(
                ['company_id' => $company->id, 'employee_code' => $code],
                [
                    'user_id' => $u->id, 'first_name' => $fn, 'last_name' => $ln,
                    'email' => $email, 'mobile' => $mobile, 'gender' => $gender,
                    'joining_date' => now()->subYears(1), 'branch_id' => $branch->id,
                    'department_id' => $engineering->id, 'designation_id' => $sde->id,
                    'reporting_manager_id' => $manager->id,
                    'employment_type' => 'full_time', 'status' => 'active',
                    'pf_applicable' => true, 'esic_applicable' => true,
                ]
            );
        }

        // ---- One demo login per role (so every persona can be explored) -----
        $roleUsers = [
            ['hr@acme.test', 'Anjali Mehta', '9876500010', 'hr_manager', 'ACM010', $hr->id ?? $engineering->id],
            ['accounts@acme.test', 'Suresh Iyer', '9876500011', 'accounts', 'ACM011', null],
            ['marketing@acme.test', 'Neha Gupta', '9876500012', 'marketing', 'ACM012', null],
            ['developer@acme.test', 'Karan Patel', '9876500013', 'developer', 'ACM013', $engineering->id],
            ['teamlead@acme.test', 'Vikas Shah', '9876500015', 'team_lead', 'ACM015', $engineering->id],
            ['coordinator@acme.test', 'Pooja Rao', '9876500014', 'coordinator', 'ACM014', $engineering->id],
        ];
        foreach ($roleUsers as [$email, $name, $mobile, $role, $code, $deptId]) {
            $u = User::updateOrCreate(
                ['company_id' => $company->id, 'email' => $email],
                ['name' => $name, 'mobile' => $mobile, 'role' => $role, 'is_active' => true]
            );
            $u->syncRoles([$role]);

            // Give them an employee profile so attendance / daily reports work.
            [$fn, $ln] = array_pad(explode(' ', $name, 2), 2, '');
            Employee::updateOrCreate(
                ['company_id' => $company->id, 'employee_code' => $code],
                [
                    'user_id' => $u->id, 'first_name' => $fn, 'last_name' => $ln,
                    'email' => $email, 'mobile' => $mobile,
                    'joining_date' => now()->subYears(2), 'branch_id' => $branch->id,
                    'department_id' => $deptId, 'designation_id' => $sde->id,
                    'employment_type' => 'full_time', 'status' => 'active',
                ]
            );
        }

        // ---- Seed a few CRM enquiries + one worked lead ---------------------
        $marketingUser = User::where('company_id', $company->id)->where('role', 'marketing')->first();
        $samples = [
            ['Rohit Sharma', 'rohit@startup.io', '9000000001', 'Startup.io', 'Need HRMS for 40 people', 'new', false],
            ['Meera Joshi', 'meera@retailco.in', '9000000002', 'RetailCo', 'Payroll + attendance enquiry', 'new', false],
            ['Vikram Desai', 'vikram@buildtech.com', '9000000003', 'BuildTech', 'Interested in Enterprise plan', 'contacted', true],
        ];
        foreach ($samples as [$n, $e, $p, $cn, $msg, $status, $isLead]) {
            $enq = Enquiry::updateOrCreate(
                ['company_id' => $company->id, 'email' => $e],
                [
                    'name' => $n, 'phone' => $p, 'company_name' => $cn, 'subject' => 'Website Enquiry',
                    'message' => $msg, 'source' => 'website', 'status' => $status, 'is_lead' => $isLead,
                    'assigned_to' => $isLead ? $marketingUser?->id : null,
                    'converted_at' => $isLead ? now()->subDays(2) : null,
                ]
            );
            if ($isLead && $marketingUser) {
                \App\Models\LeadActivity::updateOrCreate(
                    ['company_id' => $company->id, 'enquiry_id' => $enq->id, 'type' => 'call'],
                    ['user_id' => $marketingUser->id, 'outcome' => 'interested', 'note' => 'Spoke to decision maker, demo scheduled.']
                );
            }
        }
    }
}
