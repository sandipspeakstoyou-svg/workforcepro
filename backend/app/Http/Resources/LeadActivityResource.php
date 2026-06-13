<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LeadActivityResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'type'        => $this->type,
            'outcome'     => $this->outcome,
            'note'        => $this->note,
            'from_status' => $this->from_status,
            'to_status'   => $this->to_status,
            'next_follow_up_at' => $this->next_follow_up_at?->toDateString(),
            'user'        => $this->whenLoaded('user', fn () => $this->user ? ['id' => $this->user->id, 'name' => $this->user->name] : null),
            'created_at'  => $this->created_at?->toIso8601String(),
        ];
    }
}
