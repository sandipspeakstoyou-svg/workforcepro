<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AnnouncementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'title'         => $this->title,
            'body'          => $this->body,
            'scope'         => $this->scope,
            'department_id' => $this->department_id,
            'branch_id'     => $this->branch_id,
            'priority'      => $this->priority,
            'is_published'  => (bool) $this->is_published,
            'published_at'  => $this->published_at?->toIso8601String(),
            'expires_at'    => $this->expires_at?->toDateString(),
            'created_by'    => $this->created_by,
            'created_at'    => $this->created_at?->toIso8601String(),
        ];
    }
}
