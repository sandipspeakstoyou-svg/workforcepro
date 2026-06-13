<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LeaveTypeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                => $this->id,
            'name'              => $this->name,
            'code'              => $this->code,
            'annual_quota'      => $this->annual_quota,
            'is_paid'           => (bool) $this->is_paid,
            'carry_forward'     => (bool) $this->carry_forward,
            'max_carry_forward' => $this->max_carry_forward,
            'is_active'         => (bool) $this->is_active,
        ];
    }
}
