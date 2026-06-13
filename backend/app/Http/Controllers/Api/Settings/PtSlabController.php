<?php

namespace App\Http\Controllers\Api\Settings;

use App\Http\Controllers\Controller;
use App\Models\PtSlab;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PtSlabController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('settings.view')) {
            return ApiResponse::forbidden();
        }

        $query = PtSlab::query();
        $this->applyApiQuery($query, $request,
            searchable: ['state'],
            filterable: ['is_active', 'state', 'gender'],
            sortable:   ['state', 'min_amount', 'created_at'],
        );

        return ApiResponse::success(
            $query->paginate($this->perPage($request)),
            'PT slabs retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('settings.create')) {
            return ApiResponse::forbidden();
        }

        $slab = PtSlab::create($this->validateData($request));

        return ApiResponse::created($slab, 'PT slab created.');
    }

    public function show(Request $request, PtSlab $ptSlab)
    {
        if (! $request->user()->can('settings.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success($ptSlab);
    }

    public function update(Request $request, PtSlab $ptSlab)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }

        $ptSlab->update($this->validateData($request));

        return ApiResponse::success($ptSlab->fresh(), 'PT slab updated.');
    }

    public function destroy(Request $request, PtSlab $ptSlab)
    {
        if (! $request->user()->can('settings.delete')) {
            return ApiResponse::forbidden();
        }

        $ptSlab->delete();

        return ApiResponse::success(null, 'PT slab deleted.');
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'state'      => ['required', 'string', 'max:255'],
            'min_amount' => ['required', 'numeric', 'min:0'],
            'max_amount' => ['nullable', 'numeric', 'min:0'],
            'tax_amount' => ['required', 'numeric', 'min:0'],
            'gender'     => ['required', Rule::in(['all', 'male', 'female'])],
            'is_active'  => ['nullable', 'boolean'],
        ]);
    }
}
