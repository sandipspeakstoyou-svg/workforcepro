<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectDocument;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ProjectDocumentController extends Controller
{
    /** HR / Project Coordinator / Admin can add or remove project docs. */
    protected function canManage(Request $request): bool
    {
        return $request->user()->can('projects.update')
            || in_array($request->user()->role, ['company_admin', 'hr_manager', 'coordinator'], true);
    }

    /** Everyone in the company (employee/HR/admin/accounts) can view project docs. */
    public function index(Request $request, Project $project)
    {
        $query = ProjectDocument::with('uploader:id,name')
            ->where('project_id', $project->id);

        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        // Date-wise (newest first) — like a CRM timeline.
        return ApiResponse::success(
            $query->orderByDesc('doc_date')->orderByDesc('id')->get(),
            'Project documents.'
        );
    }

    public function store(Request $request, Project $project)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden('Only HR, Admin or a Project Coordinator can add documents.');
        }

        $isMom = $request->input('type') === 'mom';

        $data = $request->validate([
            'type'     => ['required', Rule::in(['scope', 'mom', 'enhancement', 'other'])],
            'title'    => ['required', 'string', 'max:255'],
            // MOMs are text-only (notes required); other docs require a PDF/file.
            'notes'    => [$isMom ? 'required' : 'nullable', 'string'],
            'doc_date' => ['nullable', 'date'],
            'file'     => [$isMom ? 'nullable' : 'required', 'file', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,txt,png,jpg,jpeg', 'max:10240'],
        ]);

        $payload = [
            'project_id'  => $project->id,
            'type'        => $data['type'],
            'title'       => $data['title'],
            'notes'       => $data['notes'] ?? null,
            'doc_date'    => $data['doc_date'] ?? now()->toDateString(),
            'uploaded_by' => $request->user()->id,
            'file_path'   => null,
        ];

        if (! $isMom && $request->hasFile('file')) {
            $file = $request->file('file');
            $payload['file_path']     = $file->store("projects/{$project->company_id}/{$project->id}", 'public');
            $payload['original_name'] = $file->getClientOriginalName();
            $payload['mime_type']     = $file->getClientMimeType();
            $payload['size']          = $file->getSize();
        }

        $doc = ProjectDocument::create($payload);

        return ApiResponse::created($doc->load('uploader:id,name'), $isMom ? 'MOM saved.' : 'Document uploaded.');
    }

    public function destroy(Request $request, ProjectDocument $document)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden();
        }
        if ($document->file_path) {
            Storage::disk('public')->delete($document->file_path);
        }
        $document->delete();
        return ApiResponse::success(null, 'Removed.');
    }
}
