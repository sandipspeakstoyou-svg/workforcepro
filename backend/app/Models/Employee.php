<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Employee extends Model
{
    use BelongsToCompany, SoftDeletes;

    protected $fillable = [
        'company_id', 'user_id', 'employee_code', 'first_name', 'last_name',
        'email', 'mobile', 'gender', 'dob', 'address', 'joining_date',
        'branch_id', 'department_id', 'designation_id', 'reporting_manager_id',
        'employment_type', 'status', 'exit_date',
        'emergency_contact_name', 'emergency_contact_mobile', 'emergency_contact_relation',
        'bank_name', 'bank_account_number', 'bank_ifsc', 'pan_number', 'aadhaar_number',
        'pf_applicable', 'uan', 'pf_number',
        'esic_applicable', 'esic_number', 'photo',
    ];

    protected $casts = [
        'dob'             => 'date',
        'joining_date'    => 'date',
        'exit_date'       => 'date',
        'pf_applicable'   => 'boolean',
        'esic_applicable' => 'boolean',
    ];

    protected $appends = ['full_name'];

    public function getFullNameAttribute(): string
    {
        return trim($this->first_name . ' ' . $this->last_name);
    }

    /**
     * Auto-generate the next employee code for a company:
     * first 3 letters of the company name + hyphen + zero-padded sequence,
     * e.g. "Acme Technologies" → ACM-001, ACM-002, …
     */
    public static function generateCode(Company $company): string
    {
        $prefix = strtoupper(
            \Illuminate\Support\Str::of($company->name)
                ->replaceMatches('/[^A-Za-z]/', '')
                ->substr(0, 3)
                ->padRight(3, 'X')
        );

        $max = 0;
        foreach (static::where('company_id', $company->id)->where('employee_code', 'like', $prefix . '-%')->pluck('employee_code') as $code) {
            if (preg_match('/-(\d+)$/', (string) $code, $m)) {
                $max = max($max, (int) $m[1]);
            }
        }

        $next = $max + 1;
        do {
            $code = $prefix . '-' . str_pad((string) $next, 3, '0', STR_PAD_LEFT);
            $next++;
        } while (static::where('company_id', $company->id)->where('employee_code', $code)->exists());

        return $code;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function designation(): BelongsTo
    {
        return $this->belongsTo(Designation::class);
    }

    public function reportingManager(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'reporting_manager_id');
    }

    public function salaryStructure(): HasOne
    {
        return $this->hasOne(SalaryStructure::class)->where('is_active', true)->latestOfMany();
    }

    public function documents(): HasMany
    {
        return $this->hasMany(EmployeeDocument::class);
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    public function leaves(): HasMany
    {
        return $this->hasMany(Leave::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class, 'assignee_id');
    }
}
