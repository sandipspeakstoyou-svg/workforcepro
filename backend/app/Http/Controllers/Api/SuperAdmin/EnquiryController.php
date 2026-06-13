<?php

namespace App\Http\Controllers\Api\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Http\Resources\EnquiryResource;
use App\Models\Enquiry;
use App\Models\LeadActivity;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Super Admin CRM for PLATFORM enquiries (website contact form → company_id null).
 */
class EnquiryController extends Controller
{
    use HandlesApiQuery;

    /** Platform-only enquiries. */
    protected function base()
    {
        return Enquiry::whereNull('company_id');
    }

    public function index(Request $request)
    {
        $query = $this->base()->with('assignee')->withCount('activities');
        $this->applyApiQuery($query, $request,
            searchable: ['name', 'email', 'phone', 'company_name', 'subject'],
            filterable: ['status', 'is_lead', 'source'],
            sortable:   ['created_at', 'next_follow_up_at', 'status'],
        );
        return ApiResponse::success(EnquiryResource::collection($query->paginate($this->perPage($request))), 'Website enquiries.');
    }

    public function pipeline()
    {
        $counts = $this->base()->selectRaw('status, COUNT(*) as count')->groupBy('status')->pluck('count', 'status');
        $pipeline = [];
        foreach (Enquiry::STATUSES as $s) {
            $pipeline[$s] = (int) ($counts[$s] ?? 0);
        }
        return ApiResponse::success([
            'statuses'      => Enquiry::STATUSES,
            'pipeline'      => $pipeline,
            'total'         => $this->base()->count(),
            'leads'         => $this->base()->where('is_lead', true)->count(),
            'new_enquiries' => $this->base()->where('is_lead', false)->where('status', 'new')->count(),
            'won'           => $this->base()->where('status', 'won')->count(),
        ]);
    }

    public function show(Enquiry $enquiry)
    {
        abort_unless($enquiry->company_id === null, 404);
        return ApiResponse::success(new EnquiryResource($enquiry->load('assignee', 'activities.user')));
    }

    public function convert(Request $request, Enquiry $enquiry)
    {
        abort_unless($enquiry->company_id === null, 404);
        $enquiry->update([
            'is_lead' => true,
            'converted_at' => $enquiry->converted_at ?? now(),
            'status' => $enquiry->status === 'new' ? 'contacted' : $enquiry->status,
            'assigned_to' => $enquiry->assigned_to ?? $request->user()->id,
        ]);
        return ApiResponse::success(new EnquiryResource($enquiry->fresh('assignee')), 'Converted to lead.');
    }

    public function updateStatus(Request $request, Enquiry $enquiry)
    {
        abort_unless($enquiry->company_id === null, 404);
        $data = $request->validate([
            'status' => ['required', Rule::in(Enquiry::STATUSES)],
            'note'   => ['nullable', 'string'],
            'next_follow_up_at' => ['nullable', 'date'],
        ]);
        $from = $enquiry->status;
        $closed = in_array($data['status'], ['won', 'lost'], true);
        $enquiry->update([
            'status' => $data['status'], 'is_lead' => true,
            'next_follow_up_at' => $data['next_follow_up_at'] ?? $enquiry->next_follow_up_at,
            'closed_at' => $closed ? ($enquiry->closed_at ?? now()) : null,
        ]);
        LeadActivity::create([
            'company_id' => null, 'enquiry_id' => $enquiry->id, 'user_id' => $request->user()->id,
            'type' => 'status_change', 'note' => $data['note'] ?? null,
            'from_status' => $from, 'to_status' => $data['status'],
        ]);
        return ApiResponse::success(new EnquiryResource($enquiry->fresh('assignee')), 'Status updated.');
    }

    public function addActivity(Request $request, Enquiry $enquiry)
    {
        abort_unless($enquiry->company_id === null, 404);
        $data = $request->validate([
            'type'    => ['required', Rule::in(['call', 'email', 'meeting', 'note', 'whatsapp'])],
            'outcome' => ['nullable', Rule::in(['connected', 'no_answer', 'busy', 'switched_off', 'wrong_number', 'interested', 'not_interested', 'na'])],
            'note'    => ['nullable', 'string'],
            'next_follow_up_at' => ['nullable', 'date'],
        ]);
        $activity = LeadActivity::create([
            'company_id' => null, 'enquiry_id' => $enquiry->id, 'user_id' => $request->user()->id,
            'type' => $data['type'], 'outcome' => $data['outcome'] ?? 'na',
            'note' => $data['note'] ?? null, 'next_follow_up_at' => $data['next_follow_up_at'] ?? null,
        ]);
        if (! empty($data['next_follow_up_at'])) {
            $enquiry->update(['next_follow_up_at' => $data['next_follow_up_at']]);
        }
        return ApiResponse::created($activity->load('user'), 'Activity logged.');
    }

    public function destroy(Enquiry $enquiry)
    {
        abort_unless($enquiry->company_id === null, 404);
        $enquiry->delete();
        return ApiResponse::success(null, 'Enquiry deleted.');
    }
}
