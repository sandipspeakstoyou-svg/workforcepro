<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BranchResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                => $this->id,
            'name'              => $this->name,
            'code'              => $this->code,
            'address'           => $this->address,
            'city'              => $this->city,
            'state'             => $this->state,
            'pincode'           => $this->pincode,
            'latitude'          => $this->latitude,
            'longitude'         => $this->longitude,
            'attendance_radius' => $this->attendance_radius,
            'is_active'         => (bool) $this->is_active,
            'created_at'        => $this->created_at?->toIso8601String(),
        ];
    }
}
