<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BranchResource;
use App\Models\Branch;
use App\Services\SubscriptionService;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('branches.view')) {
            return ApiResponse::forbidden();
        }

        $query = Branch::query();
        $this->applyApiQuery($query, $request,
            searchable: ['name', 'code', 'city', 'state'],
            filterable: ['is_active', 'city', 'state'],
            sortable:   ['name', 'code', 'created_at'],
        );

        return ApiResponse::success(
            BranchResource::collection($query->paginate($this->perPage($request))),
            'Branches retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('branches.create')) {
            return ApiResponse::forbidden();
        }

        if (! app(SubscriptionService::class)->canAddBranch($request->user()->company)) {
            return ApiResponse::error('Branch limit reached for your plan.', 422);
        }

        $data = $this->validateData($request);

        $branch = Branch::create($data);

        return ApiResponse::created(new BranchResource($branch), 'Branch created.');
    }

    public function show(Request $request, Branch $branch)
    {
        if (! $request->user()->can('branches.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(new BranchResource($branch));
    }

    public function update(Request $request, Branch $branch)
    {
        if (! $request->user()->can('branches.update')) {
            return ApiResponse::forbidden();
        }

        $branch->update($this->validateData($request));

        return ApiResponse::success(new BranchResource($branch->fresh()), 'Branch updated.');
    }

    public function destroy(Request $request, Branch $branch)
    {
        if (! $request->user()->can('branches.delete')) {
            return ApiResponse::forbidden();
        }

        $branch->delete();

        return ApiResponse::success(null, 'Branch deleted.');
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'name'              => ['required', 'string', 'max:255'],
            'code'              => ['nullable', 'string', 'max:50'],
            'address'           => ['nullable', 'string'],
            'city'              => ['nullable', 'string', 'max:255'],
            'state'             => ['nullable', 'string', 'max:255'],
            'pincode'           => ['nullable', 'string', 'max:20'],
            'latitude'          => ['nullable', 'numeric', 'between:-90,90'],
            'longitude'         => ['nullable', 'numeric', 'between:-180,180'],
            'attendance_radius' => ['nullable', 'integer', 'min:0'],
            'is_active'         => ['nullable', 'boolean'],
        ]);
    }
}
