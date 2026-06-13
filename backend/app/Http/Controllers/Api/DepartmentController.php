<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DepartmentResource;
use App\Models\Department;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DepartmentController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('departments.view')) {
            return ApiResponse::forbidden();
        }

        $query = Department::with('branch');
        $this->applyApiQuery($query, $request,
            searchable: ['name', 'code'],
            filterable: ['is_active', 'branch_id'],
            sortable:   ['name', 'code', 'created_at'],
        );

        return ApiResponse::success(
            DepartmentResource::collection($query->paginate($this->perPage($request))),
            'Departments retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('departments.create')) {
            return ApiResponse::forbidden();
        }

        $department = Department::create($this->validateData($request));

        return ApiResponse::created(
            new DepartmentResource($department->load('branch')),
            'Department created.'
        );
    }

    public function show(Request $request, Department $department)
    {
        if (! $request->user()->can('departments.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(new DepartmentResource($department->load('branch')));
    }

    public function update(Request $request, Department $department)
    {
        if (! $request->user()->can('departments.update')) {
            return ApiResponse::forbidden();
        }

        $department->update($this->validateData($request));

        return ApiResponse::success(
            new DepartmentResource($department->fresh()->load('branch')),
            'Department updated.'
        );
    }

    public function destroy(Request $request, Department $department)
    {
        if (! $request->user()->can('departments.delete')) {
            return ApiResponse::forbidden();
        }

        $department->delete();

        return ApiResponse::success(null, 'Department deleted.');
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'name'      => ['required', 'string', 'max:255'],
            'code'      => ['nullable', 'string', 'max:50'],
            'branch_id' => [
                'nullable',
                Rule::exists('branches', 'id')->where('company_id', $request->user()->company_id),
            ],
            'is_active' => ['nullable', 'boolean'],
        ]);
    }
}
