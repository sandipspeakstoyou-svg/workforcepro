<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\EnquiryResource;
use App\Models\Enquiry;
use App\Models\LeadActivity;
use App\Support\ApiResponse;
use App\Support\Concerns\HandlesApiQuery;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EnquiryController extends Controller
{
    use HandlesApiQuery;

    /** List enquiries / leads (CRM). */
    public function index(Request $request)
    {
        if (! $request->user()->can('crm.view')) {
            return ApiResponse::forbidden();
        }

        $query = Enquiry::with('assignee')->withCount('activities');
        $this->applyApiQuery($query, $request,
            searchable: ['name', 'email', 'phone', 'company_name', 'subject'],
            filterable: ['status', 'is_lead', 'assigned_to', 'source'],
            sortable:   ['created_at', 'next_follow_up_at', 'status'],
        );

        return ApiResponse::success(
            EnquiryResource::collection($query->paginate($this->perPage($request))),
            'Enquiries retrieved.'
        );
    }

    /** Pipeline counts by status (for the CRM board / dashboard). */
    public function pipeline(Request $request)
    {
        if (! $request->user()->can('crm.view')) {
            return ApiResponse::forbidden();
        }

        $counts = Enquiry::selectRaw('status, COUNT(*) as count')
            ->groupBy('status')->pluck('count', 'status');

        $pipeline = [];
        foreach (Enquiry::STATUSES as $s) {
            $pipeline[$s] = (int) ($counts[$s] ?? 0);
        }

        return ApiResponse::success([
            'statuses'      => Enquiry::STATUSES,
            'pipeline'      => $pipeline,
            'total'         => Enquiry::count(),
            'leads'         => Enquiry::where('is_lead', true)->count(),
            'new_enquiries' => Enquiry::where('is_lead', false)->where('status', 'new')->count(),
            'won'           => Enquiry::where('status', 'won')->count(),
        ]);
    }

    public function show(Request $request, Enquiry $enquiry)
    {
        if (! $request->user()->can('crm.view')) {
            return ApiResponse::forbidden();
        }
        return ApiResponse::success(new EnquiryResource($enquiry->load('assignee', 'activities.user')));
    }

    /** Manually add an enquiry/lead. */
    public function store(Request $request)
    {
        if (! $request->user()->can('crm.create')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'name'         => ['required', 'string', 'max:255'],
            'email'        => ['nullable', 'email'],
            'phone'        => ['nullable', 'string', 'max:20'],
            'company_name' => ['nullable', 'string', 'max:255'],
            'subject'      => ['nullable', 'string', 'max:255'],
            'message'      => ['nullable', 'string'],
            'source'       => ['nullable', 'string', 'max:50'],
            'estimated_value' => ['nullable', 'numeric', 'min:0'],
        ]);

        $enquiry = Enquiry::create($data + ['source' => $data['source'] ?? 'manual', 'status' => 'new']);

        // Notify the company about the new lead via its own SMTP + Firebase (both optional, never fatal).
        app(\App\Services\CompanyMailService::class)->sendLeadNotification($enquiry);
        app(\App\Services\PushService::class)->sendToCompany(
            $enquiry->company_id,
            'New Lead Enquiry',
            $enquiry->name . ($enquiry->company_name ? " — {$enquiry->company_name}" : ''),
            ['enquiry_id' => $enquiry->id, 'type' => 'lead']
        );

        return ApiResponse::created(new EnquiryResource($enquiry), 'Enquiry added.');
    }

    /** Mark an enquiry as a lead (the marketing team picks it up). */
    public function convert(Request $request, Enquiry $enquiry)
    {
        if (! $request->user()->can('crm.update')) {
            return ApiResponse::forbidden();
        }

        $enquiry->update([
            'is_lead'      => true,
            'converted_at' => $enquiry->converted_at ?? now(),
            'status'       => $enquiry->status === 'new' ? 'contacted' : $enquiry->status,
            'assigned_to'  => $enquiry->assigned_to ?? $request->user()->id,
        ]);

        LeadActivity::create([
            'company_id' => $enquiry->company_id,
            'enquiry_id' => $enquiry->id,
            'user_id'    => $request->user()->id,
            'type'       => 'status_change',
            'note'       => 'Marked as lead',
            'to_status'  => $enquiry->status,
        ]);

        return ApiResponse::success(new EnquiryResource($enquiry->fresh('assignee')), 'Converted to lead.');
    }

    /** Update lead pipeline status. */
    public function updateStatus(Request $request, Enquiry $enquiry)
    {
        if (! $request->user()->can('crm.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(Enquiry::STATUSES)],
            'note'   => ['nullable', 'string'],
            'next_follow_up_at' => ['nullable', 'date'],
            'estimated_value'   => ['nullable', 'numeric', 'min:0'],
        ]);

        $from = $enquiry->status;
        $closed = in_array($data['status'], ['won', 'lost'], true);

        $enquiry->update([
            'status'    => $data['status'],
            'is_lead'   => true,
            'next_follow_up_at' => $data['next_follow_up_at'] ?? $enquiry->next_follow_up_at,
            'estimated_value'   => $data['estimated_value'] ?? $enquiry->estimated_value,
            'closed_at' => $closed ? ($enquiry->closed_at ?? now()) : null,
        ]);

        LeadActivity::create([
            'company_id'  => $enquiry->company_id,
            'enquiry_id'  => $enquiry->id,
            'user_id'     => $request->user()->id,
            'type'        => 'status_change',
            'note'        => $data['note'] ?? null,
            'from_status' => $from,
            'to_status'   => $data['status'],
            'next_follow_up_at' => $data['next_follow_up_at'] ?? null,
        ]);

        return ApiResponse::success(new EnquiryResource($enquiry->fresh('assignee')), 'Status updated.');
    }

    /** Assign a lead to a marketing user. */
    public function assign(Request $request, Enquiry $enquiry)
    {
        if (! $request->user()->can('crm.update')) {
            return ApiResponse::forbidden();
        }
        $data = $request->validate([
            'assigned_to' => ['required', Rule::exists('users', 'id')->where('company_id', $request->user()->company_id)],
        ]);
        $enquiry->update(['assigned_to' => $data['assigned_to'], 'is_lead' => true]);
        return ApiResponse::success(new EnquiryResource($enquiry->fresh('assignee')), 'Lead assigned.');
    }

    /** Log a call / activity on a lead. */
    public function addActivity(Request $request, Enquiry $enquiry)
    {
        if (! $request->user()->can('crm.update')) {
            return ApiResponse::forbidden();
        }

        $data = $request->validate([
            'type'    => ['required', Rule::in(['call', 'email', 'meeting', 'note', 'whatsapp'])],
            'outcome' => ['nullable', Rule::in(['connected', 'no_answer', 'busy', 'switched_off', 'wrong_number', 'interested', 'not_interested', 'na'])],
            'note'    => ['nullable', 'string'],
            'next_follow_up_at' => ['nullable', 'date'],
        ]);

        $activity = LeadActivity::create([
            'company_id' => $enquiry->company_id,
            'enquiry_id' => $enquiry->id,
            'user_id'    => $request->user()->id,
            'type'       => $data['type'],
            'outcome'    => $data['outcome'] ?? 'na',
            'note'       => $data['note'] ?? null,
            'next_follow_up_at' => $data['next_follow_up_at'] ?? null,
        ]);

        if (! empty($data['next_follow_up_at'])) {
            $enquiry->update(['next_follow_up_at' => $data['next_follow_up_at']]);
        }

        return ApiResponse::created($activity->load('user'), 'Activity logged.');
    }

    public function destroy(Request $request, Enquiry $enquiry)
    {
        if (! $request->user()->can('crm.delete')) {
            return ApiResponse::forbidden();
        }
        $enquiry->delete();
        return ApiResponse::success(null, 'Enquiry deleted.');
    }
}
