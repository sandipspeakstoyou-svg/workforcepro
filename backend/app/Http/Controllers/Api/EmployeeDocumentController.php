<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EmployeeDocumentResource;
use App\Models\Employee;
use App\Models\EmployeeDocument;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class EmployeeDocumentController extends Controller
{
    public function index(Request $request, Employee $employee)
    {
        if (! $request->user()->can('documents.view')) {
            return ApiResponse::forbidden();
        }

        $documents = $employee->documents()->latest()->get();

        return ApiResponse::success(
            EmployeeDocumentResource::collection($documents),
            'Documents retrieved.'
        );
    }

    public function store(Request $request, Employee $employee)
    {
        if (! $request->user()->can('documents.create')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'type'       => ['required', Rule::in([
                'aadhaar', 'pan', 'resume', 'offer_letter', 'appointment_letter',
                'salary_slip', 'experience_letter', 'other',
            ])],
            'title'      => ['required', 'string', 'max:255'],
            'file'       => ['required', 'file', 'max:5120'],
            'expires_at' => ['nullable', 'date'],
        ]);

        $file = $request->file('file');
        $path = $file->store("documents/{$employee->company_id}", 'public');

        $document = $employee->documents()->create([
            'company_id'  => $employee->company_id,
            'type'        => $data['type'],
            'title'       => $data['title'],
            'file_path'   => $path,
            'mime_type'   => $file->getClientMimeType(),
            'size'        => $file->getSize(),
            'expires_at'  => $data['expires_at'] ?? null,
            'uploaded_by' => $request->user()->id,
        ]);

        return ApiResponse::created(
            new EmployeeDocumentResource($document),
            'Document uploaded.'
        );
    }

    public function destroy(Request $request, EmployeeDocument $document)
    {
        if (! $request->user()->can('documents.delete')) {
            return ApiResponse::forbidden();
        }

        if ($document->file_path) {
            Storage::disk('public')->delete($document->file_path);
        }

        $document->delete();

        return ApiResponse::success(null, 'Document deleted.');
    }
}
