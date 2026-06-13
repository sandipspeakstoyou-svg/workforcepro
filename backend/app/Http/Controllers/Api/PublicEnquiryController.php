<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enquiry;
use App\Support\ApiResponse;
use App\Support\TenantContext;
use Illuminate\Http\Request;

/**
 * Public (unauthenticated) enquiry capture from the marketing website.
 * Website enquiries are PLATFORM-level (company_id = null) and handled by the
 * Super Admin only — they are never routed to a tenant company.
 */
class PublicEnquiryController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'name'         => ['required', 'string', 'max:255'],
            'email'        => ['nullable', 'email', 'max:255'],
            'phone'        => ['nullable', 'string', 'max:20'],
            'company_name' => ['nullable', 'string', 'max:255'],
            'subject'      => ['nullable', 'string', 'max:255'],
            'message'      => ['required', 'string'],
        ]);

        TenantContext::set(null); // platform context

        $enquiry = Enquiry::create([
            'company_id'   => null, // platform / Super Admin
            'name'         => $data['name'],
            'email'        => $data['email'] ?? null,
            'phone'        => $data['phone'] ?? null,
            'company_name' => $data['company_name'] ?? null,
            'subject'      => $data['subject'] ?? 'Website Enquiry',
            'message'      => $data['message'],
            'source'       => 'website',
            'status'       => 'new',
            'is_lead'      => false,
        ]);

        // Notify the platform Super Admin via the configured mailer (never fatal).
        $notify = env('SUPER_ADMIN_EMAIL');
        if ($notify) {
            try {
                \Illuminate\Support\Facades\Mail::to($notify)
                    ->send(new \App\Mail\EnquiryLeadMail($enquiry));
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('[Enquiry] super-admin notify failed: ' . $e->getMessage());
            }
        }

        return ApiResponse::success(null, "Thanks! We've received your enquiry and will get back to you shortly.");
    }
}
