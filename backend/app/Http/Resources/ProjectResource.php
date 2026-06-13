<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'name'        => $this->name,
            'code'        => $this->code,
            'client_name' => $this->client_name,
            'description' => $this->description,
            'start_date'  => $this->start_date?->toDateString(),
            'end_date'    => $this->end_date?->toDateString(),
            'priority'    => $this->priority,
            'status'      => $this->status,
            'progress'    => $this->progress,

            'project_manager' => $this->whenLoaded('projectManager', fn () => $this->projectManager ? [
                'id'   => $this->projectManager->id,
                'name' => $this->projectManager->full_name,
            ] : null),

            'members' => $this->whenLoaded('members', fn () => $this->members->map(fn ($member) => [
                'employee_id' => $member->id,
                'name'        => $member->full_name,
                'role'        => $member->pivot->role,
            ])->values()),

            'task_counts' => $this->whenLoaded('tasks', fn () => $this->tasks
                ->groupBy('status')
                ->map->count()),

            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
