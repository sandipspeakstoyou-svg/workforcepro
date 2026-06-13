<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AnnouncementResource;
use App\Models\Announcement;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AnnouncementController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('announcements.view')) {
            return ApiResponse::forbidden();
        }

        $query = Announcement::query();
        $this->applyApiQuery($query, $request,
            searchable: ['title', 'body'],
            filterable: ['scope', 'priority', 'is_published', 'department_id', 'branch_id'],
            sortable:   ['published_at', 'priority', 'created_at'],
        );

        return ApiResponse::success(
            AnnouncementResource::collection($query->paginate($this->perPage($request))),
            'Announcements retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('announcements.create')) {
            return ApiResponse::forbidden();
        }

        $data = $this->validateData($request);

        $data['created_by'] = $request->user()->id;
        if (! empty($data['is_published'])) {
            $data['published_at'] = now();
        }

        $announcement = Announcement::create($data);

        return ApiResponse::created(new AnnouncementResource($announcement), 'Announcement created.');
    }

    public function show(Request $request, Announcement $announcement)
    {
        if (! $request->user()->can('announcements.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(new AnnouncementResource($announcement));
    }

    public function update(Request $request, Announcement $announcement)
    {
        if (! $request->user()->can('announcements.update')) {
            return ApiResponse::forbidden();
        }

        $data = $this->validateData($request);

        // Stamp published_at when first publishing.
        if (! empty($data['is_published']) && ! $announcement->published_at) {
            $data['published_at'] = now();
        }

        $announcement->update($data);

        return ApiResponse::success(new AnnouncementResource($announcement->fresh()), 'Announcement updated.');
    }

    public function destroy(Request $request, Announcement $announcement)
    {
        if (! $request->user()->can('announcements.delete')) {
            return ApiResponse::forbidden();
        }

        $announcement->delete();

        return ApiResponse::success(null, 'Announcement deleted.');
    }

    /** Feed for the current user: published, not expired, scoped to them. */
    public function feed(Request $request)
    {
        $employee = $request->user()->employee;

        $query = Announcement::query()
            ->where('is_published', true)
            ->where(function ($q) {
                $q->whereNull('expires_at')->orWhereDate('expires_at', '>=', now()->toDateString());
            });

        if ($employee) {
            $query->where(function ($q) use ($employee) {
                $q->where('scope', 'company')
                    ->orWhere(function ($d) use ($employee) {
                        $d->where('scope', 'department')->where('department_id', $employee->department_id);
                    })
                    ->orWhere(function ($b) use ($employee) {
                        $b->where('scope', 'branch')->where('branch_id', $employee->branch_id);
                    });
            });
        }

        $query->orderByDesc('published_at')->orderByDesc('created_at');

        return ApiResponse::success(
            AnnouncementResource::collection($query->paginate($this->perPage($request))),
            'Announcement feed.'
        );
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'title'         => ['required', 'string', 'max:255'],
            'body'          => ['required', 'string'],
            'scope'         => ['required', Rule::in(['company', 'department', 'branch'])],
            'department_id' => [
                'nullable',
                'required_if:scope,department',
                Rule::exists('departments', 'id')->where('company_id', $request->user()->company_id),
            ],
            'branch_id'     => [
                'nullable',
                'required_if:scope,branch',
                Rule::exists('branches', 'id')->where('company_id', $request->user()->company_id),
            ],
            'priority'      => ['required', Rule::in(['normal', 'important', 'urgent'])],
            'is_published'  => ['nullable', 'boolean'],
            'expires_at'    => ['nullable', 'date'],
        ]);
    }
}
