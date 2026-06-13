<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Meeting;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MeetingController extends Controller
{
    /** Team meetings are visible to everyone in the company. */
    public function index(Request $request)
    {
        $meetings = Meeting::with('creator:id,name')
            ->where('is_active', true)
            ->orderByDesc('scheduled_at')
            ->paginate((int) $request->input('per_page', 20));

        return ApiResponse::success($meetings, 'Team meetings.');
    }

    /** Only HR / Admin (crm.create or settings) can add meeting links. */
    protected function canManage(Request $request): bool
    {
        return $request->user()->can('crm.create')
            || in_array($request->user()->role, ['company_admin', 'hr_manager'], true);
    }

    public function store(Request $request)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden('Only HR or Admin can add meeting links.');
        }

        $data = $request->validate([
            'title'        => ['required', 'string', 'max:255'],
            'description'  => ['nullable', 'string'],
            'link'         => ['required', 'url', 'max:500'],
            'platform'     => ['nullable', Rule::in(['gmeet', 'zoom', 'teams', 'other'])],
            'scheduled_at' => ['nullable', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:5', 'max:1440'],
        ]);

        $meeting = Meeting::create($data + [
            'platform'   => $data['platform'] ?? $this->detectPlatform($data['link']),
            'created_by' => $request->user()->id,
        ]);

        return ApiResponse::created($meeting->load('creator:id,name'), 'Meeting added.');
    }

    public function update(Request $request, Meeting $meeting)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden();
        }
        $data = $request->validate([
            'title'        => ['sometimes', 'required', 'string', 'max:255'],
            'description'  => ['nullable', 'string'],
            'link'         => ['sometimes', 'required', 'url', 'max:500'],
            'platform'     => ['nullable', Rule::in(['gmeet', 'zoom', 'teams', 'other'])],
            'scheduled_at' => ['nullable', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:5', 'max:1440'],
            'is_active'    => ['nullable', 'boolean'],
        ]);
        $meeting->update($data);
        return ApiResponse::success($meeting->fresh('creator:id,name'), 'Meeting updated.');
    }

    public function destroy(Request $request, Meeting $meeting)
    {
        if (! $this->canManage($request)) {
            return ApiResponse::forbidden();
        }
        $meeting->delete();
        return ApiResponse::success(null, 'Meeting removed.');
    }

    protected function detectPlatform(string $link): string
    {
        $l = strtolower($link);
        if (str_contains($l, 'meet.google')) return 'gmeet';
        if (str_contains($l, 'zoom.')) return 'zoom';
        if (str_contains($l, 'teams.')) return 'teams';
        return 'other';
    }
}
