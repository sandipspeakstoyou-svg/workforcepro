<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('projects.view')) {
            return ApiResponse::forbidden();
        }

        $query = Project::with(['projectManager', 'members']);

        $this->applyApiQuery(
            $query, $request,
            searchable: ['name', 'client_name', 'code'],
            filterable: ['status', 'priority'],
            sortable:   ['name', 'start_date', 'end_date', 'priority', 'status', 'created_at'],
        );

        return ApiResponse::success(
            ProjectResource::collection($query->paginate($this->perPage($request))),
            'Projects retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('projects.create')) {
            return ApiResponse::forbidden();
        }

        $companyId = $request->user()->company_id;

        $data = $request->validate([
            'name'               => ['required', 'string', 'max:255'],
            'code'               => ['nullable', 'string', 'max:100'],
            'client_name'        => ['nullable', 'string', 'max:255'],
            'description'        => ['nullable', 'string'],
            'start_date'         => ['nullable', 'date'],
            'end_date'           => ['nullable', 'date', 'after_or_equal:start_date'],
            'priority'           => ['nullable', Rule::in(['low', 'medium', 'high', 'critical'])],
            'status'             => ['nullable', Rule::in(['planned', 'in_progress', 'on_hold', 'completed', 'delivered', 'closed', 'cancelled'])],
            'progress'           => ['nullable', 'integer', 'between:0,100'],
            'project_manager_id' => ['nullable', Rule::exists('employees', 'id')->where('company_id', $companyId)],
            'members'                => ['nullable', 'array'],
            'members.*.employee_id'  => ['required', Rule::exists('employees', 'id')->where('company_id', $companyId)],
            'members.*.role'         => ['required', Rule::in(['member', 'coordinator', 'manager'])],
        ]);

        $members = $data['members'] ?? [];
        unset($data['members']);

        $project = DB::transaction(function () use ($data, $members, $companyId) {
            $project = Project::create($data);
            $this->syncMembers($project, $members, $companyId);
            return $project;
        });

        return ApiResponse::created(
            new ProjectResource($project->load(['projectManager', 'members'])),
            'Project created.'
        );
    }

    public function show(Request $request, Project $project)
    {
        if (! $request->user()->can('projects.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(
            new ProjectResource($project->load(['projectManager', 'members', 'tasks']))
        );
    }

    public function update(Request $request, Project $project)
    {
        if (! $request->user()->can('projects.update')) {
            return ApiResponse::forbidden();
        }

        $companyId = $request->user()->company_id;

        $data = $request->validate([
            'name'               => ['sometimes', 'required', 'string', 'max:255'],
            'code'               => ['nullable', 'string', 'max:100'],
            'client_name'        => ['nullable', 'string', 'max:255'],
            'description'        => ['nullable', 'string'],
            'start_date'         => ['nullable', 'date'],
            'end_date'           => ['nullable', 'date', 'after_or_equal:start_date'],
            'priority'           => ['nullable', Rule::in(['low', 'medium', 'high', 'critical'])],
            'status'             => ['nullable', Rule::in(['planned', 'in_progress', 'on_hold', 'completed', 'delivered', 'closed', 'cancelled'])],
            'progress'           => ['nullable', 'integer', 'between:0,100'],
            'project_manager_id' => ['nullable', Rule::exists('employees', 'id')->where('company_id', $companyId)],
            'members'                => ['nullable', 'array'],
            'members.*.employee_id'  => ['required', Rule::exists('employees', 'id')->where('company_id', $companyId)],
            'members.*.role'         => ['required', Rule::in(['member', 'coordinator', 'manager'])],
        ]);

        $members = $data['members'] ?? null;
        unset($data['members']);

        DB::transaction(function () use ($project, $data, $members, $companyId) {
            $project->update($data);
            if (is_array($members)) {
                $this->syncMembers($project, $members, $companyId);
            }
        });

        return ApiResponse::success(
            new ProjectResource($project->fresh()->load(['projectManager', 'members'])),
            'Project updated.'
        );
    }

    public function destroy(Request $request, Project $project)
    {
        if (! $request->user()->can('projects.delete')) {
            return ApiResponse::forbidden();
        }

        $project->delete();

        return ApiResponse::success(null, 'Project deleted.');
    }

    /** Sync the project_members pivot from an array of {employee_id, role}. */
    protected function syncMembers(Project $project, array $members, int $companyId): void
    {
        $pivot = [];
        foreach ($members as $member) {
            $pivot[$member['employee_id']] = [
                'role'       => $member['role'],
                'company_id' => $companyId,
            ];
        }

        $project->members()->sync($pivot);
    }
}
