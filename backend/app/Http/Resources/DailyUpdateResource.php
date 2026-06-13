<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DailyUpdateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'       => $this->id,
            'employee' => $this->whenLoaded('employee', fn () => $this->employee ? [
                'id'   => $this->employee->id,
                'name' => $this->employee->full_name,
            ] : null),
            'project' => $this->whenLoaded('project', fn () => $this->project ? [
                'id'   => $this->project->id,
                'name' => $this->project->name,
            ] : null),
            'task' => $this->whenLoaded('task', fn () => $this->task ? [
                'id'    => $this->task->id,
                'title' => $this->task->title,
            ] : null),

            'date'           => $this->date?->toDateString(),
            'work_completed' => $this->work_completed,
            'hours_worked'   => $this->hours_worked,
            'challenges'     => $this->challenges,
            'blockers'       => $this->blockers,
            'tomorrow_plan'  => $this->tomorrow_plan,
            'attachments'    => $this->attachments,
            'status'         => $this->status,

            'coordinator_id'          => $this->coordinator_id,
            'coordinator_reviewed_at' => $this->coordinator_reviewed_at?->toIso8601String(),
            'coordinator_remarks'     => $this->coordinator_remarks,
            'manager_id'              => $this->manager_id,
            'manager_approved_at'     => $this->manager_approved_at?->toIso8601String(),
            'manager_remarks'         => $this->manager_remarks,

            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
