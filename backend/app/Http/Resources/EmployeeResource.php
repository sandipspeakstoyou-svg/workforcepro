<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmployeeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'employee_code' => $this->employee_code,
            'first_name'    => $this->first_name,
            'last_name'     => $this->last_name,
            'full_name'     => $this->full_name,
            'email'         => $this->email,
            'mobile'        => $this->mobile,
            'gender'        => $this->gender,
            'dob'           => $this->dob?->toDateString(),
            'address'       => $this->address,
            'joining_date'  => $this->joining_date?->toDateString(),
            'exit_date'     => $this->exit_date?->toDateString(),
            'employment_type' => $this->employment_type,
            'status'        => $this->status,

            'branch'        => $this->whenLoaded('branch', fn () => ['id' => $this->branch?->id, 'name' => $this->branch?->name]),
            'department'    => $this->whenLoaded('department', fn () => ['id' => $this->department?->id, 'name' => $this->department?->name]),
            'designation'   => $this->whenLoaded('designation', fn () => ['id' => $this->designation?->id, 'name' => $this->designation?->name]),
            'reporting_manager' => $this->whenLoaded('reportingManager', fn () => $this->reportingManager ? [
                'id' => $this->reportingManager->id, 'name' => $this->reportingManager->full_name,
            ] : null),

            'emergency_contact' => [
                'name'     => $this->emergency_contact_name,
                'mobile'   => $this->emergency_contact_mobile,
                'relation' => $this->emergency_contact_relation,
            ],
            'bank' => [
                'bank_name'      => $this->bank_name,
                'account_number' => $this->bank_account_number,
                'ifsc'           => $this->bank_ifsc,
            ],
            'pan_number'     => $this->pan_number,
            'aadhaar_number' => $this->aadhaar_number,

            'pf' => [
                'applicable' => (bool) $this->pf_applicable,
                'uan'        => $this->uan,
                'pf_number'  => $this->pf_number,
            ],
            'esic' => [
                'applicable' => (bool) $this->esic_applicable,
                'number'     => $this->esic_number,
            ],

            'photo'        => $this->photo,
            'user_id'      => $this->user_id,
            'created_at'   => $this->created_at?->toIso8601String(),
        ];
    }
}
