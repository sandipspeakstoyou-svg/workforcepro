<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class EmployeeDocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'employee_id' => $this->employee_id,
            'type'        => $this->type,
            'title'       => $this->title,
            'file_path'   => $this->file_path,
            'file_url'    => $this->file_path ? Storage::disk('public')->url($this->file_path) : null,
            'mime_type'   => $this->mime_type,
            'size'        => $this->size,
            'expires_at'  => $this->expires_at?->toDateString(),
            'uploaded_by' => $this->uploaded_by,
            'created_at'  => $this->created_at?->toIso8601String(),
        ];
    }
}
