<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DesignationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'name'          => $this->name,
            'code'          => $this->code,
            'department_id' => $this->department_id,
            'department'    => $this->whenLoaded('department', fn () => $this->department ? [
                'id' => $this->department->id, 'name' => $this->department->name,
            ] : null),
            'is_active'     => (bool) $this->is_active,
            'created_at'    => $this->created_at?->toIso8601String(),
        ];
    }
}
