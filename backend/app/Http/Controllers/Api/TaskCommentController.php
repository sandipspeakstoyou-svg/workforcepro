<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\TaskComment;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;

class TaskCommentController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request, Task $task)
    {
        if (! $request->user()->can('tasks.view')) {
            return ApiResponse::forbidden();
        }

        $comments = $task->comments()
            ->with('user')
            ->orderBy('created_at')
            ->paginate($this->perPage($request));

        $comments->getCollection()->transform(fn ($comment) => [
            'id'         => $comment->id,
            'body'       => $comment->body,
            'user'       => $comment->user ? ['id' => $comment->user->id, 'name' => $comment->user->name] : null,
            'created_at' => $comment->created_at?->toIso8601String(),
        ]);

        return ApiResponse::success($comments, 'Comments retrieved.');
    }

    public function store(Request $request, Task $task)
    {
        if (! $request->user()->can('tasks.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'body' => ['required', 'string'],
        ]);

        $comment = $task->comments()->create([
            'user_id' => $request->user()->id,
            'body'    => $data['body'],
        ]);

        $comment->load('user');

        return ApiResponse::created([
            'id'         => $comment->id,
            'body'       => $comment->body,
            'user'       => $comment->user ? ['id' => $comment->user->id, 'name' => $comment->user->name] : null,
            'created_at' => $comment->created_at?->toIso8601String(),
        ], 'Comment added.');
    }
}
