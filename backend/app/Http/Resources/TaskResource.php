<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'    => $this->id,
            'project' => $this->whenLoaded('project', fn () => $this->project ? [
                'id'   => $this->project->id,
                'name' => $this->project->name,
            ] : null),
            'title'           => $this->title,
            'description'     => $this->description,
            'priority'        => $this->priority,
            'status'          => $this->status,
            'due_date'        => $this->due_date?->toDateString(),
            'estimated_hours' => $this->estimated_hours,
            'actual_hours'    => $this->actual_hours,

            'assignee' => $this->whenLoaded('assignee', fn () => $this->assignee ? [
                'id'   => $this->assignee->id,
                'name' => $this->assignee->full_name,
            ] : null),

            'created_by'     => $this->created_by,
            'completed_at'   => $this->completed_at?->toIso8601String(),
            'comments_count' => $this->whenCounted('comments'),
            'created_at'     => $this->created_at?->toIso8601String(),
        ];
    }
}
