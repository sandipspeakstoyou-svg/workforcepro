<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EnquiryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'name'          => $this->name,
            'email'         => $this->email,
            'phone'         => $this->phone,
            'company_name'  => $this->company_name,
            'subject'       => $this->subject,
            'message'       => $this->message,
            'source'        => $this->source,
            'is_lead'       => (bool) $this->is_lead,
            'status'        => $this->status,
            'estimated_value' => $this->estimated_value,
            'next_follow_up_at' => $this->next_follow_up_at?->toDateString(),
            'notes'         => $this->notes,
            'assigned_to'   => $this->assigned_to,
            'assignee'      => $this->whenLoaded('assignee', fn () => $this->assignee ? ['id' => $this->assignee->id, 'name' => $this->assignee->name] : null),
            'activities'    => LeadActivityResource::collection($this->whenLoaded('activities')),
            'activities_count' => $this->whenCounted('activities'),
            'converted_at'  => $this->converted_at?->toIso8601String(),
            'closed_at'     => $this->closed_at?->toIso8601String(),
            'created_at'    => $this->created_at?->toIso8601String(),
        ];
    }
}
