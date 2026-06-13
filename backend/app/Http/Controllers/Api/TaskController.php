<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('tasks.view')) {
            return ApiResponse::forbidden();
        }

        $query = Task::with(['project', 'assignee'])->withCount('comments');

        $this->applyApiQuery(
            $query, $request,
            searchable: ['title', 'description'],
            filterable: ['project_id', 'status', 'priority', 'assignee_id'],
            sortable:   ['title', 'due_date', 'priority', 'status', 'created_at'],
        );

        return ApiResponse::success(
            TaskResource::collection($query->paginate($this->perPage($request))),
            'Tasks retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('tasks.create')) {
            return ApiResponse::forbidden();
        }

        $companyId = $request->user()->company_id;

        $data = $request->validate([
            'project_id'      => ['nullable', Rule::exists('projects', 'id')->where('company_id', $companyId)],
            'title'           => ['required', 'string', 'max:255'],
            'description'     => ['nullable', 'string'],
            'priority'        => ['nullable', Rule::in(['low', 'medium', 'high', 'critical'])],
            'status'          => ['nullable', Rule::in(['todo', 'in_progress', 'in_review', 'completed', 'blocked', 'cancelled'])],
            'due_date'        => ['nullable', 'date'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'actual_hours'    => ['nullable', 'numeric', 'min:0'],
            'assignee_id'     => ['nullable', Rule::exists('employees', 'id')->where('company_id', $companyId)],
        ]);

        $data['created_by'] = $request->user()->id;

        if (($data['status'] ?? null) === 'completed') {
            $data['completed_at'] = now();
        }

        $task = Task::create($data);

        return ApiResponse::created(
            new TaskResource($task->load(['project', 'assignee'])),
            'Task created.'
        );
    }

    public function show(Request $request, Task $task)
    {
        if (! $request->user()->can('tasks.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(
            new TaskResource($task->load(['project', 'assignee'])->loadCount('comments'))
        );
    }

    public function update(Request $request, Task $task)
    {
        if (! $request->user()->can('tasks.update')) {
            return ApiResponse::forbidden();
        }

        $companyId = $request->user()->company_id;

        $data = $request->validate([
            'project_id'      => ['nullable', Rule::exists('projects', 'id')->where('company_id', $companyId)],
            'title'           => ['sometimes', 'required', 'string', 'max:255'],
            'description'     => ['nullable', 'string'],
            'priority'        => ['nullable', Rule::in(['low', 'medium', 'high', 'critical'])],
            'status'          => ['nullable', Rule::in(['todo', 'in_progress', 'in_review', 'completed', 'blocked', 'cancelled'])],
            'due_date'        => ['nullable', 'date'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'actual_hours'    => ['nullable', 'numeric', 'min:0'],
            'assignee_id'     => ['nullable', Rule::exists('employees', 'id')->where('company_id', $companyId)],
        ]);

        // Stamp completion when moving into the completed state.
        if (array_key_exists('status', $data)) {
            if ($data['status'] === 'completed' && ! $task->completed_at) {
                $data['completed_at'] = now();
            } elseif ($data['status'] !== 'completed') {
                $data['completed_at'] = null;
            }
        }

        $task->update($data);

        return ApiResponse::success(
            new TaskResource($task->fresh()->load(['project', 'assignee'])),
            'Task updated.'
        );
    }

    public function reassign(Request $request, Task $task)
    {
        if (! $request->user()->can('tasks.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'assignee_id' => ['required', Rule::exists('employees', 'id')->where('company_id', $request->user()->company_id)],
        ]);

        $task->update(['assignee_id' => $data['assignee_id']]);

        return ApiResponse::success(
            new TaskResource($task->fresh()->load(['project', 'assignee'])),
            'Task reassigned.'
        );
    }

    public function timeline(Request $request, Task $task)
    {
        if (! $request->user()->can('tasks.view')) {
            return ApiResponse::forbidden();
        }

        $task->load(['project', 'assignee', 'comments' => function ($query) {
            $query->with('user')->orderBy('created_at');
        }]);

        return ApiResponse::success([
            'task'     => new TaskResource($task),
            'comments' => $task->comments->map(fn ($comment) => [
                'id'         => $comment->id,
                'body'       => $comment->body,
                'user'       => $comment->user ? ['id' => $comment->user->id, 'name' => $comment->user->name] : null,
                'created_at' => $comment->created_at?->toIso8601String(),
            ])->values(),
        ], 'Task timeline.');
    }

    public function destroy(Request $request, Task $task)
    {
        if (! $request->user()->can('tasks.delete')) {
            return ApiResponse::forbidden();
        }

        $task->delete();

        return ApiResponse::success(null, 'Task deleted.');
    }
}
