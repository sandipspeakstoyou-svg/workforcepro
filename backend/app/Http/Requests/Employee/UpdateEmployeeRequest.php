<?php

namespace App\Http\Requests\Employee;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateEmployeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('employees.update') ?? false;
    }

    public function rules(): array
    {
        $companyId = $this->user()->company_id;
        $employeeId = $this->route('employee')?->id ?? $this->route('employee');

        return [
            'employee_code' => [
                'sometimes', 'required', 'string', 'max:50',
                Rule::unique('employees', 'employee_code')->where('company_id', $companyId)->ignore($employeeId),
            ],
            'first_name'    => ['sometimes', 'required', 'string', 'max:255'],
            'last_name'     => ['nullable', 'string', 'max:255'],
            'email'         => ['nullable', 'email', 'max:255'],
            'mobile'        => ['nullable', 'string', 'max:20'],
            'gender'        => ['nullable', Rule::in(['male', 'female', 'other'])],
            'dob'           => ['nullable', 'date'],
            'address'       => ['nullable', 'string'],
            'joining_date'  => ['nullable', 'date'],
            'exit_date'     => ['nullable', 'date'],
            'branch_id'         => ['nullable', Rule::exists('branches', 'id')->where('company_id', $companyId)],
            'department_id'     => ['nullable', Rule::exists('departments', 'id')->where('company_id', $companyId)],
            'designation_id'    => ['nullable', Rule::exists('designations', 'id')->where('company_id', $companyId)],
            'reporting_manager_id' => ['nullable', Rule::exists('employees', 'id')->where('company_id', $companyId)],
            'employment_type' => ['nullable', Rule::in(['full_time', 'part_time', 'contract', 'intern'])],
            'status'        => ['nullable', Rule::in(['active', 'inactive', 'resigned', 'terminated', 'on_notice'])],

            'emergency_contact_name'     => ['nullable', 'string', 'max:255'],
            'emergency_contact_mobile'   => ['nullable', 'string', 'max:20'],
            'emergency_contact_relation' => ['nullable', 'string', 'max:100'],
            'bank_name'           => ['nullable', 'string', 'max:255'],
            'bank_account_number' => ['nullable', 'string', 'max:30'],
            'bank_ifsc'           => ['nullable', 'string', 'max:20'],
            'pan_number'          => ['nullable', 'string', 'max:20'],
            'aadhaar_number'      => ['nullable', 'string', 'max:20'],
            'pf_applicable'   => ['nullable', 'boolean'],
            'uan'             => ['nullable', 'string', 'max:20'],
            'pf_number'       => ['nullable', 'string', 'max:30'],
            'esic_applicable' => ['nullable', 'boolean'],
            'esic_number'     => ['nullable', 'string', 'max:30'],
        ];
    }
}
