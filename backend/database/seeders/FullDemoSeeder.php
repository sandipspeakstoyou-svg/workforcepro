<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\Attendance;
use App\Models\Award;
use App\Models\Branch;
use App\Models\Company;
use App\Models\Department;
use App\Models\Designation;
use App\Models\DailyUpdate;
use App\Models\Employee;
use App\Models\EmployeeDocument;
use App\Models\Enquiry;
use App\Models\EsicSetting;
use App\Models\Holiday;
use App\Models\IdCardTemplate;
use App\Models\LeaveBalance;
use App\Models\LeaveType;
use App\Models\LocationPing;
use App\Models\Leave;
use App\Models\LeadActivity;
use App\Models\Meeting;
use App\Models\PfSetting;
use App\Models\Plan;
use App\Models\Project;
use App\Models\ProjectDocument;
use App\Models\ProjectPayment;
use App\Models\PtSlab;
use App\Models\Shift;
use App\Models\Subscription;
use App\Models\Task;
use App\Models\TaskComment;
use App\Models\User;
use App\Support\TenantContext;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Rich demo data: 3 companies, every role, and every major table populated.
 * Default password for ALL demo logins: "password".
 */
class FullDemoSeeder extends Seeder
{
    protected string $pwd;

    public function run(): void
    {
        $this->pwd = Hash::make('password');

        $companies = [
            ['code' => 'DEMO12345', 'name' => 'Acme Technologies Pvt Ltd', 'domain' => 'acme.test', 'industry' => 'Information Technology', 'plan' => 'growth', 'city' => 'Pune', 'state' => 'Maharashtra', 'lat' => 18.5912700, 'lng' => 73.7389800],
            ['code' => 'NIMBUS01', 'name' => 'Nimbus Retail Pvt Ltd', 'domain' => 'nimbus.test', 'industry' => 'Retail', 'plan' => 'enterprise', 'city' => 'Bengaluru', 'state' => 'Karnataka', 'lat' => 12.9715987, 'lng' => 77.5945627],
            ['code' => 'CREST01', 'name' => 'Crestline Logistics Pvt Ltd', 'domain' => 'crestline.test', 'industry' => 'Logistics', 'plan' => 'growth', 'city' => 'Mumbai', 'state' => 'Maharashtra', 'lat' => 19.0759837, 'lng' => 72.8776559],
        ];

        foreach ($companies as $cfg) {
            $this->seedCompany($cfg);
        }

        $this->seedPlatformEnquiries();
    }

    protected function seedCompany(array $cfg): void
    {
        $company = Company::updateOrCreate(
            ['company_code' => $cfg['code']],
            [
                'name' => $cfg['name'], 'contact_person' => 'Admin User',
                'mobile' => '90000' . rand(10000, 99999), 'email' => 'admin@' . $cfg['domain'],
                'address' => $cfg['city'] . ', ' . $cfg['state'], 'gst_number' => '27ABCDE1234F1Z' . rand(1, 9),
                'industry' => $cfg['industry'], 'employee_strength' => 50,
                'latitude' => $cfg['lat'], 'longitude' => $cfg['lng'], 'status' => 'active',
            ]
        );
        TenantContext::set($company->id);

        // Subscription
        $plan = Plan::where('slug', $cfg['plan'])->first() ?? Plan::first();
        Subscription::where('company_id', $company->id)->update(['status' => 'expired']);
        Subscription::create([
            'company_id' => $company->id, 'plan_id' => $plan->id, 'billing_cycle' => 'yearly',
            'status' => 'active', 'amount' => $plan->yearly_price, 'starts_at' => now(), 'ends_at' => now()->addYear(),
        ]);

        // Org structure
        $branch = Branch::updateOrCreate(
            ['company_id' => $company->id, 'name' => $cfg['city'] . ' HQ'],
            ['code' => strtoupper(substr($cfg['city'], 0, 3)), 'city' => $cfg['city'], 'state' => $cfg['state'],
             'pincode' => '4110' . rand(10, 99), 'latitude' => $cfg['lat'], 'longitude' => $cfg['lng'],
             'attendance_radius' => 200, 'is_active' => true]
        );
        $eng = Department::updateOrCreate(['company_id' => $company->id, 'name' => 'Engineering'], ['branch_id' => $branch->id, 'code' => 'ENG', 'is_active' => true]);
        $ops = Department::updateOrCreate(['company_id' => $company->id, 'name' => 'Operations'], ['branch_id' => $branch->id, 'code' => 'OPS', 'is_active' => true]);
        $hrDept = Department::updateOrCreate(['company_id' => $company->id, 'name' => 'Human Resources'], ['branch_id' => $branch->id, 'code' => 'HR', 'is_active' => true]);
        $sde = Designation::updateOrCreate(['company_id' => $company->id, 'name' => 'Software Engineer'], ['department_id' => $eng->id, 'is_active' => true]);
        $lead = Designation::updateOrCreate(['company_id' => $company->id, 'name' => 'Team Lead'], ['department_id' => $eng->id, 'is_active' => true]);
        $execDes = Designation::updateOrCreate(['company_id' => $company->id, 'name' => 'Executive'], ['department_id' => $ops->id, 'is_active' => true]);

        Shift::updateOrCreate(['company_id' => $company->id, 'name' => 'General'], ['is_default' => true, 'is_active' => true]);

        // Statutory + ID card template + leave types
        PfSetting::updateOrCreate(['company_id' => $company->id], []);
        EsicSetting::updateOrCreate(['company_id' => $company->id], []);
        PtSlab::updateOrCreate(['company_id' => $company->id, 'state' => $cfg['state'], 'min_amount' => 0], ['max_amount' => null, 'tax_amount' => 200, 'gender' => 'all', 'is_active' => true]);
        IdCardTemplate::updateOrCreate(['company_id' => $company->id], ['fields' => IdCardTemplate::defaultFields()]);

        $leaveTypes = [];
        foreach ([['Casual Leave', 'CL', 12], ['Sick Leave', 'SL', 8], ['Earned Leave', 'EL', 15]] as [$ln, $lc, $lq]) {
            $leaveTypes[$lc] = LeaveType::updateOrCreate(['company_id' => $company->id, 'code' => $lc], ['name' => $ln, 'annual_quota' => $lq, 'is_paid' => true, 'is_active' => true]);
        }
        // An unpaid leave type so payroll LOP can be demonstrated
        $leaveTypes['LWP'] = LeaveType::updateOrCreate(['company_id' => $company->id, 'code' => 'LWP'], ['name' => 'Leave Without Pay', 'annual_quota' => 0, 'is_paid' => false, 'is_active' => true]);

        // Role logins (these are the demo accounts)
        $roleUsers = [
            ['admin', 'Admin', 'company_admin', $hrDept, $execDes],
            ['hr', 'HR Manager', 'hr_manager', $hrDept, $execDes],
            ['accounts', 'Accounts Lead', 'accounts', $ops, $execDes],
            ['marketing', 'Marketing Lead', 'marketing', $ops, $execDes],
            ['developer', 'Developer', 'developer', $eng, $sde],
            ['lead', 'Team Lead', 'team_lead', $eng, $lead],
            ['coord', 'Coordinator', 'coordinator', $eng, $execDes],
        ];

        $employees = [];
        $i = 0;
        foreach ($roleUsers as [$slug, $title, $role, $dept, $desig]) {
            $i++;
            $email = "{$slug}@{$cfg['domain']}";
            $first = $title; $last = explode(' ', $cfg['name'])[0];
            $u = User::updateOrCreate(
                ['company_id' => $company->id, 'email' => $email],
                ['name' => "{$title}", 'mobile' => '9' . rand(100000000, 999999999), 'role' => $role, 'is_active' => true, 'password' => $this->pwd]
            );
            $u->syncRoles([$role]);

            $emp = Employee::updateOrCreate(
                ['company_id' => $company->id, 'employee_code' => strtoupper(substr($cfg['code'], 0, 3)) . '-' . str_pad((string) $i, 3, '0', STR_PAD_LEFT)],
                [
                    'user_id' => $u->id, 'first_name' => $first, 'last_name' => $last, 'email' => $email,
                    'mobile' => $u->mobile, 'gender' => $i % 2 ? 'male' : 'female', 'dob' => now()->subYears(28 + $i)->subDays($i * 11),
                    'blood_group' => ['A+', 'B+', 'O+', 'AB+'][$i % 4], 'address' => $cfg['city'],
                    'joining_date' => now()->subYears(rand(1, 4))->subDays(rand(0, 300)),
                    'branch_id' => $branch->id, 'department_id' => $dept->id, 'designation_id' => $desig->id,
                    'employment_type' => 'full_time', 'status' => 'active',
                    'emergency_contact_name' => 'Family', 'emergency_contact_mobile' => '9' . rand(100000000, 999999999), 'emergency_contact_relation' => 'Parent',
                    'bank_name' => 'HDFC Bank', 'bank_account_number' => (string) rand(10000000000, 99999999999), 'bank_ifsc' => 'HDFC000' . rand(1000, 9999),
                    'pan_number' => 'ABCDE' . rand(1000, 9999) . 'F', 'aadhaar_number' => (string) rand(100000000000, 999999999999),
                    'pf_applicable' => true, 'uan' => (string) rand(100000000000, 999999999999),
                    'esic_applicable' => $i > 4, 'esic_number' => $i > 4 ? (string) rand(1000000000, 9999999999) : null,
                ]
            );
            $employees[$slug] = $emp;
            $this->salary($company, $emp, 35000 + $i * 4000);
        }

        // A few extra plain employees (data richness)
        foreach (['Rohit Sharma', 'Sneha Iyer', 'Amit Verma'] as $idx => $full) {
            $i++;
            [$f, $l] = array_pad(explode(' ', $full, 2), 2, '');
            $emp = Employee::updateOrCreate(
                ['company_id' => $company->id, 'employee_code' => strtoupper(substr($cfg['code'], 0, 3)) . '-' . str_pad((string) $i, 3, '0', STR_PAD_LEFT)],
                ['first_name' => $f, 'last_name' => $l, 'email' => strtolower($f) . '@' . $cfg['domain'], 'mobile' => '9' . rand(100000000, 999999999),
                 'gender' => $idx % 2 ? 'female' : 'male', 'blood_group' => 'O+', 'joining_date' => now()->subYears(1),
                 'branch_id' => $branch->id, 'department_id' => $eng->id, 'designation_id' => $sde->id,
                 'reporting_manager_id' => $employees['lead']->id ?? null, 'employment_type' => 'full_time', 'status' => 'active', 'pf_applicable' => true, 'esic_applicable' => true]
            );
            $employees['extra' . $idx] = $emp;
            $this->salary($company, $emp, 30000 + $idx * 3000);
        }

        // Documents for a couple of employees
        foreach (array_slice($employees, 0, 4) as $emp) {
            foreach (['aadhaar' => 'Aadhaar Card', 'pan' => 'PAN Card', 'offer_letter' => 'Offer Letter'] as $type => $tt) {
                EmployeeDocument::updateOrCreate(
                    ['company_id' => $company->id, 'employee_id' => $emp->id, 'type' => $type],
                    ['title' => $tt, 'file_path' => "documents/{$company->id}/{$emp->id}/{$type}.pdf", 'mime_type' => 'application/pdf', 'size' => rand(50000, 400000), 'uploaded_by' => $employees['hr']->user_id ?? null]
                );
            }
        }

        $this->attendance($company, $employees, $branch);
        $this->locationPings($company, $employees, $cfg);
        $this->leaves($company, $employees, $leaveTypes);
        $this->projects($company, $employees);
        $this->extras($company, $employees, $eng, $branch);

        // Payroll for last month (uses salary + attendance)
        try {
            app(\App\Services\Payroll\PayrollService::class)->generate($company, (int) now()->subMonth()->year, (int) now()->subMonth()->month, $employees['admin']->user_id ?? null);
        } catch (\Throwable $e) {
            // ignore in seed
        }
    }

    protected function salary(Company $company, Employee $emp, float $gross): void
    {
        \App\Models\SalaryStructure::where('employee_id', $emp->id)->update(['is_active' => false]);
        $s = \App\Models\SalaryStructure::create(['company_id' => $company->id, 'employee_id' => $emp->id, 'ctc' => $gross * 12, 'gross_monthly' => $gross, 'effective_from' => now()->subYear(), 'is_active' => true]);
        $s->components()->create(['company_id' => $company->id, 'name' => 'Basic', 'type' => 'earning', 'calculation' => 'percentage_of_gross', 'value' => 50, 'sort_order' => 1]);
        $s->components()->create(['company_id' => $company->id, 'name' => 'HRA', 'type' => 'earning', 'calculation' => 'percentage_of_basic', 'value' => 40, 'sort_order' => 2]);
        $s->components()->create(['company_id' => $company->id, 'name' => 'Special Allowance', 'type' => 'earning', 'calculation' => 'fixed', 'value' => round($gross * 0.2, 2), 'sort_order' => 3]);
    }

    /** Today's field-location trail: 5–6 GPS pings per employee, drifting from the company base. */
    protected function locationPings(Company $company, array $employees, array $cfg): void
    {
        $baseLat = (float) $cfg['lat'];
        $baseLng = (float) $cfg['lng'];

        $e = 0;
        foreach ($employees as $emp) {
            // Each employee starts a little offset and walks a slightly different direction.
            $startLat = $baseLat + (($e % 5) - 2) * 0.003;
            $startLng = $baseLng + (($e % 3) - 1) * 0.003;
            $dirLat = (($e % 2) ? 1 : -1) * 0.0018;
            $dirLng = (($e % 4) < 2 ? 1 : -1) * 0.0022;

            $count = rand(5, 6);
            $clock = now()->startOfDay()->addHours(9)->addMinutes(rand(0, 20)); // ~9 AM start
            for ($i = 0; $i < $count; $i++) {
                LocationPing::create([
                    'company_id'  => $company->id,
                    'employee_id' => $emp->id,
                    'latitude'    => round($startLat + $dirLat * $i + (rand(-6, 6) / 10000), 7),
                    'longitude'   => round($startLng + $dirLng * $i + (rand(-6, 6) / 10000), 7),
                    'accuracy'    => rand(6, 25),
                    'address'     => $i === 0 ? 'Check-in' : null,
                    'recorded_at' => $clock->copy()->addMinutes($i * rand(25, 45)),
                ]);
            }
            $e++;
        }
    }

    protected function attendance(Company $company, array $employees, Branch $branch): void
    {
        foreach ($employees as $emp) {
            for ($d = 1; $d <= 20; $d++) {
                $date = now()->subDays($d);
                if ($date->dayOfWeek === Carbon::SUNDAY) {
                    continue;
                }
                $r = rand(1, 10);
                $status = $r <= 8 ? 'present' : ($r === 9 ? 'half_day' : 'absent');
                if ($status === 'absent') {
                    continue;
                }
                $type = $r <= 6 ? 'office' : ($r <= 8 ? 'work_from_home' : 'field_visit');
                $in = $date->copy()->setTime(9, rand(25, 55));
                $out = $date->copy()->setTime($status === 'half_day' ? 13 : 18, rand(20, 50));
                Attendance::updateOrCreate(
                    ['employee_id' => $emp->id, 'date' => $date->toDateString()],
                    ['company_id' => $company->id, 'check_in_at' => $in, 'check_out_at' => $out,
                     'check_in_lat' => $branch->latitude, 'check_in_lng' => $branch->longitude, 'check_in_type' => $type,
                     'check_out_type' => $type, 'worked_minutes' => $in->diffInMinutes($out), 'status' => $status,
                     'is_late' => $in->hour > 9 || ($in->hour === 9 && $in->minute > 45)]
                );
            }
        }
    }

    protected function leaves(Company $company, array $employees, array $types): void
    {
        $year = now()->year;
        foreach ($employees as $emp) {
            foreach ($types as $t) {
                LeaveBalance::updateOrCreate(
                    ['employee_id' => $emp->id, 'leave_type_id' => $t->id, 'year' => $year],
                    ['company_id' => $company->id, 'allocated' => $t->annual_quota, 'used' => 0, 'pending' => 0]
                );
            }
        }
        $dev = $employees['developer'] ?? null;
        $coord = $employees['coord'] ?? null;
        if ($dev) {
            Leave::updateOrCreate(
                ['company_id' => $company->id, 'employee_id' => $dev->id, 'from_date' => now()->subDays(5)->toDateString()],
                ['leave_type_id' => $types['CL']->id, 'to_date' => now()->subDays(4)->toDateString(), 'days' => 2, 'reason' => 'Family function', 'status' => 'approved', 'approved_by' => $employees['hr']->user_id ?? null, 'approved_at' => now()->subDays(6)]
            );
        }
        if ($coord) {
            Leave::updateOrCreate(
                ['company_id' => $company->id, 'employee_id' => $coord->id, 'from_date' => now()->addDays(3)->toDateString()],
                ['leave_type_id' => $types['SL']->id, 'to_date' => now()->addDays(3)->toDateString(), 'days' => 1, 'reason' => 'Medical', 'status' => 'pending']
            );
        }
    }

    protected function projects(Company $company, array $employees): void
    {
        $pm = $employees['lead'] ?? array_values($employees)[0];
        foreach ([['Mobile App Revamp', 'Internal', 'in_progress', 65], ['Client Portal', 'BrightEdge', 'in_progress', 40]] as $k => [$name, $client, $status, $progress]) {
            $project = Project::updateOrCreate(
                ['company_id' => $company->id, 'name' => $name],
                ['client_name' => $client, 'description' => 'Delivery engagement for ' . $client, 'start_date' => now()->subMonths(2), 'end_date' => now()->addMonths(2),
                 'priority' => $k ? 'high' : 'medium', 'status' => $status, 'progress' => $progress, 'project_manager_id' => $pm->id, 'contract_value' => ($k + 1) * 500000]
            );
            // members
            foreach (array_slice(array_values($employees), 3, 4) as $m) {
                $project->members()->syncWithoutDetaching([$m->id => ['company_id' => $company->id, 'role' => 'member']]);
            }
            // tasks
            foreach (['Design screens', 'Build API', 'Write tests', 'Deploy'] as $ti => $tt) {
                $task = Task::updateOrCreate(
                    ['company_id' => $company->id, 'project_id' => $project->id, 'title' => $tt],
                    ['description' => $tt . ' for ' . $name, 'priority' => ['low', 'medium', 'high', 'critical'][$ti],
                     'status' => ['completed', 'in_progress', 'todo', 'todo'][$ti], 'due_date' => now()->addDays(($ti + 1) * 5),
                     'estimated_hours' => 8 + $ti * 2, 'actual_hours' => $ti * 3, 'assignee_id' => array_values($employees)[3 + $ti % 3]->id,
                     'created_by' => $pm->user_id]
                );
                TaskComment::updateOrCreate(['company_id' => $company->id, 'task_id' => $task->id, 'body' => 'On track.'], ['user_id' => $pm->user_id]);
            }
            // payment phases
            foreach ([['Advance', 0.3, 1], ['Milestone 1', 0.4, 0.5], ['Final', 0.3, 0]] as [$pt, $amtPct, $recPct]) {
                $amt = round($project->contract_value * $amtPct, 2);
                $rec = round($amt * $recPct, 2);
                ProjectPayment::updateOrCreate(
                    ['company_id' => $company->id, 'project_id' => $project->id, 'title' => $pt],
                    ['amount' => $amt, 'received_amount' => $rec, 'status' => $rec >= $amt ? 'paid' : ($rec > 0 ? 'partial' : 'pending'),
                     'due_date' => now()->addMonths(1), 'recorded_by' => $employees['accounts']->user_id ?? null]
                );
            }
            // project scope (PDF) + MOMs (text only)
            ProjectDocument::updateOrCreate(
                ['company_id' => $company->id, 'project_id' => $project->id, 'type' => 'scope', 'title' => 'Project Scope'],
                ['doc_date' => now()->subDays(rand(20, 30)), 'file_path' => "projects/{$company->id}/{$project->id}/scope.pdf", 'original_name' => 'scope.pdf', 'mime_type' => 'application/pdf', 'size' => rand(80000, 500000), 'uploaded_by' => $pm->user_id]
            );
            foreach ([['Kickoff MOM', "Agenda: scope freeze, timelines.\nDecisions: phase plan approved.\nAction items: share API contract."], ['Sprint 1 Review MOM', "Demo completed.\nFeedback: improve dashboard.\nNext: payment module."]] as [$mt, $body]) {
                ProjectDocument::updateOrCreate(
                    ['company_id' => $company->id, 'project_id' => $project->id, 'type' => 'mom', 'title' => $mt],
                    ['doc_date' => now()->subDays(rand(2, 18)), 'notes' => $body, 'file_path' => null, 'uploaded_by' => $pm->user_id]
                );
            }
            // daily updates
            DailyUpdate::updateOrCreate(
                ['company_id' => $company->id, 'employee_id' => array_values($employees)[3]->id, 'project_id' => $project->id, 'date' => now()->subDay()->toDateString()],
                ['work_completed' => "- Implemented module\n- Reviewed PR\n- Fixed 2 bugs", 'hours_worked' => 7.5, 'tomorrow_plan' => 'Continue API work', 'status' => 'submitted']
            );
        }
    }

    protected function extras(Company $company, array $employees, Department $eng, Branch $branch): void
    {
        $admin = $employees['admin']->user_id ?? null;

        Announcement::updateOrCreate(['company_id' => $company->id, 'title' => 'Quarterly Townhall'], ['body' => 'Join us this Friday at 4 PM for the quarterly townhall.', 'scope' => 'company', 'priority' => 'important', 'is_published' => true, 'published_at' => now(), 'created_by' => $admin]);
        Announcement::updateOrCreate(['company_id' => $company->id, 'title' => 'New Leave Policy'], ['body' => 'Updated leave policy is now in effect.', 'scope' => 'company', 'priority' => 'normal', 'is_published' => true, 'published_at' => now()->subDays(3), 'created_by' => $admin]);

        Meeting::updateOrCreate(['company_id' => $company->id, 'title' => 'Weekly Standup'], ['link' => 'https://meet.google.com/abc-defg-hij', 'platform' => 'gmeet', 'scheduled_at' => now()->addDays(1)->setTime(10, 0), 'duration_minutes' => 30, 'created_by' => $employees['hr']->user_id ?? null]);

        Holiday::updateOrCreate(['company_id' => $company->id, 'date' => now()->month <= 8 ? now()->year . '-08-15' : (now()->year + 1) . '-08-15'], ['name' => 'Independence Day', 'type' => 'public', 'is_active' => true]);
        Holiday::updateOrCreate(['company_id' => $company->id, 'date' => now()->year . '-10-02'], ['name' => 'Gandhi Jayanti', 'type' => 'public', 'is_active' => true]);
        Holiday::updateOrCreate(['company_id' => $company->id, 'date' => now()->year . '-11-12'], ['name' => 'Festival (Optional)', 'type' => 'optional', 'is_active' => true]);

        foreach ([['appreciation', 'Employee of the Month', 'developer'], ['achievement', 'Best Project Delivery', 'lead'], ['reward', 'Spot Bonus', 'coord']] as [$type, $title, $who]) {
            $emp = $employees[$who] ?? null;
            if ($emp) {
                Award::updateOrCreate(
                    ['company_id' => $company->id, 'employee_id' => $emp->id, 'title' => $title],
                    ['type' => $type, 'description' => 'For outstanding contribution and dedication.', 'award_date' => now()->subDays(rand(2, 40)), 'reward_value' => $type === 'reward' ? 10000 : null, 'issued_by' => $admin]
                );
            }
        }

        // Tenant CRM leads (company marketing team)
        $mkt = $employees['marketing']->user_id ?? null;
        foreach ([['Vikram Desai', 'vikram@buildtech.com', 'BuildTech', 'contacted', true], ['Meera Joshi', 'meera@retailco.in', 'RetailCo', 'new', false]] as [$n, $e, $cn, $st, $isLead]) {
            $enq = Enquiry::updateOrCreate(
                ['company_id' => $company->id, 'email' => $e],
                ['name' => $n, 'phone' => '9' . rand(100000000, 999999999), 'company_name' => $cn, 'subject' => 'Enquiry', 'message' => 'Interested in your services.',
                 'source' => 'manual', 'status' => $st, 'is_lead' => $isLead, 'assigned_to' => $isLead ? $mkt : null, 'converted_at' => $isLead ? now()->subDays(2) : null]
            );
            if ($isLead && $mkt) {
                LeadActivity::updateOrCreate(['company_id' => $company->id, 'enquiry_id' => $enq->id, 'type' => 'call'], ['user_id' => $mkt, 'outcome' => 'interested', 'note' => 'Spoke to decision maker.']);
            }
        }
    }

    protected function seedPlatformEnquiries(): void
    {
        TenantContext::set(null);
        foreach ([
            ['Anita Desai', 'anita@techcorp.in', '9811100001', 'TechCorp', 'Interested in HRMS for 200 employees'],
            ['Rajesh Kumar', 'rajesh@growthlabs.io', '9811100002', 'GrowthLabs', 'Need a demo of payroll + attendance'],
            ['Fatima Sheikh', 'fatima@nexaretail.com', '9811100003', 'Nexa Retail', 'Pricing for multi-branch setup'],
        ] as [$n, $e, $p, $cn, $msg]) {
            Enquiry::updateOrCreate(['company_id' => null, 'email' => $e], ['name' => $n, 'phone' => $p, 'company_name' => $cn, 'subject' => 'Website Enquiry', 'message' => $msg, 'source' => 'website', 'status' => 'new', 'is_lead' => false]);
        }
    }
}
