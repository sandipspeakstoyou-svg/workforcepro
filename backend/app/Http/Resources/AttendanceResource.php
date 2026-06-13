<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AttendanceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'employee_id' => $this->employee_id,
            'employee'    => $this->whenLoaded('employee', fn () => [
                'id' => $this->employee?->id, 'name' => $this->employee?->full_name, 'code' => $this->employee?->employee_code,
            ]),
            'date'        => $this->date?->toDateString(),
            'check_in' => [
                'at'       => $this->check_in_at?->toIso8601String(),
                'lat'      => $this->check_in_lat,
                'lng'      => $this->check_in_lng,
                'distance' => $this->check_in_distance,
                'type'     => $this->check_in_type,
            ],
            'check_out' => [
                'at'       => $this->check_out_at?->toIso8601String(),
                'lat'      => $this->check_out_lat,
                'lng'      => $this->check_out_lng,
                'distance' => $this->check_out_distance,
                'type'     => $this->check_out_type,
            ],
            'worked_minutes'   => $this->worked_minutes,
            'worked_hours'     => round(($this->worked_minutes ?? 0) / 60, 2),
            'status'           => $this->status,
            'is_late'          => (bool) $this->is_late,
            'is_early_leaving' => (bool) $this->is_early_leaving,
            'is_manual'        => (bool) $this->is_manual,
            'regularization_status' => $this->regularization_status,
            'regularization_reason' => $this->regularization_reason,
            'notes'            => $this->notes,
        ];
    }
}
