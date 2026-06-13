<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LeaveResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'employee'    => $this->whenLoaded('employee', fn () => $this->employee ? [
                'id'   => $this->employee->id,
                'name' => $this->employee->full_name,
                'code' => $this->employee->employee_code,
            ] : null),
            'leave_type'  => $this->whenLoaded('leaveType', fn () => $this->leaveType ? [
                'id'   => $this->leaveType->id,
                'name' => $this->leaveType->name,
            ] : null),
            'from_date'        => $this->from_date?->toDateString(),
            'to_date'          => $this->to_date?->toDateString(),
            'is_half_day'      => (bool) $this->is_half_day,
            'days'             => $this->days,
            'reason'           => $this->reason,
            'status'           => $this->status,
            'approved_by'      => $this->approved_by,
            'approved_at'      => $this->approved_at?->toIso8601String(),
            'rejection_reason' => $this->rejection_reason,
            'created_at'       => $this->created_at?->toIso8601String(),
        ];
    }
}
