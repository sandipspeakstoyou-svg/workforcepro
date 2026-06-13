<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ShiftResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'name'             => $this->name,
            'start_time'       => $this->start_time,
            'end_time'         => $this->end_time,
            'grace_minutes'    => $this->grace_minutes,
            'half_day_minutes' => $this->half_day_minutes,
            'full_day_minutes' => $this->full_day_minutes,
            'is_default'       => (bool) $this->is_default,
            'is_active'        => (bool) $this->is_active,
            'created_at'       => $this->created_at?->toIso8601String(),
        ];
    }
}
