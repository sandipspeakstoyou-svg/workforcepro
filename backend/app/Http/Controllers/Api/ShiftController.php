<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ShiftResource;
use App\Models\Shift;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;

class ShiftController extends Controller
{
    use HandlesApiQuery;

    public function index(Request $request)
    {
        if (! $request->user()->can('settings.view')) {
            return ApiResponse::forbidden();
        }

        $query = Shift::query();
        $this->applyApiQuery($query, $request,
            searchable: ['name'],
            filterable: ['is_active', 'is_default'],
            sortable:   ['name', 'created_at'],
        );

        return ApiResponse::success(
            ShiftResource::collection($query->paginate($this->perPage($request))),
            'Shifts retrieved.'
        );
    }

    public function store(Request $request)
    {
        if (! $request->user()->can('settings.create')) {
            return ApiResponse::forbidden();
        }

        $data = $this->validateData($request);

        $shift = Shift::create($data);

        if (! empty($data['is_default'])) {
            $this->clearOtherDefaults($shift);
        }

        return ApiResponse::created(new ShiftResource($shift), 'Shift created.');
    }

    public function show(Request $request, Shift $shift)
    {
        if (! $request->user()->can('settings.view')) {
            return ApiResponse::forbidden();
        }

        return ApiResponse::success(new ShiftResource($shift));
    }

    public function update(Request $request, Shift $shift)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }

        $data = $this->validateData($request);

        $shift->update($data);

        if (! empty($data['is_default'])) {
            $this->clearOtherDefaults($shift);
        }

        return ApiResponse::success(new ShiftResource($shift->fresh()), 'Shift updated.');
    }

    public function destroy(Request $request, Shift $shift)
    {
        if (! $request->user()->can('settings.delete')) {
            return ApiResponse::forbidden();
        }

        $shift->delete();

        return ApiResponse::success(null, 'Shift deleted.');
    }

    /** Unset is_default on every other shift of the company. */
    protected function clearOtherDefaults(Shift $shift): void
    {
        Shift::where('id', '!=', $shift->id)
            ->where('is_default', true)
            ->update(['is_default' => false]);
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'name'             => ['required', 'string', 'max:255'],
            'start_time'       => ['required', 'string'],
            'end_time'         => ['required', 'string'],
            'grace_minutes'    => ['nullable', 'integer', 'min:0'],
            'half_day_minutes' => ['nullable', 'integer', 'min:0'],
            'full_day_minutes' => ['nullable', 'integer', 'min:0'],
            'is_default'       => ['nullable', 'boolean'],
            'is_active'        => ['nullable', 'boolean'],
        ]);
    }
}
