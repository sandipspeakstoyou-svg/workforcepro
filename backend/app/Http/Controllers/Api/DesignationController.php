<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DesignationResource;
use App\Models\Designation;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DesignationController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('designations.view')) {
            return ApiResponse::forbidden();
        }

        $query = Designation::with('department');
        $this->applyApiQuery($query, $request,
            searchable: ['name', 'code'],
            filterable: ['is_active', 'department_id'],
            sortable:   ['name', 'code', 'created_at'],
        );

        return ApiResponse::success(
            DesignationResource::collection($query->paginate($this->perPage($request))),
            'Designations retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('designations.create')) {
            return ApiResponse::forbidden();
        }

        $designation = Designation::create($this->validateData($request));

        return ApiResponse::created(
            new DesignationResource($designation->load('department')),
            'Designation created.'
        );
    }

    public function show(Request $request, Designation $designation)
    {
        if (! $request->user()->can('designations.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(new DesignationResource($designation->load('department')));
    }

    public function update(Request $request, Designation $designation)
    {
        if (! $request->user()->can('designations.update')) {
            return ApiResponse::forbidden();
        }

        $designation->update($this->validateData($request));

        return ApiResponse::success(
            new DesignationResource($designation->fresh()->load('department')),
            'Designation updated.'
        );
    }

    public function destroy(Request $request, Designation $designation)
    {
        if (! $request->user()->can('designations.delete')) {
            return ApiResponse::forbidden();
        }

        $designation->delete();

        return ApiResponse::success(null, 'Designation deleted.');
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'name'          => ['required', 'string', 'max:255'],
            'code'          => ['nullable', 'string', 'max:50'],
            'department_id' => [
                'nullable',
                Rule::exists('departments', 'id')->where('company_id', $request->user()->company_id),
            ],
            'is_active'     => ['nullable', 'boolean'],
        ]);
    }
}
