<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#eef1f8;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f8;padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 40px rgba(15,23,42,.12);">

        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#6366f1 0%,#4338ca 60%,#312e81 100%);padding:28px 32px;">
          <table role="presentation" width="100%"><tr>
            <td style="color:#fff;font-size:20px;font-weight:800;letter-spacing:.3px;">WorkForce<span style="color:#a7f3d0;">Pro</span></td>
            <td align="right"><span style="display:inline-block;background:rgba(255,255,255,.18);color:#fff;font-size:11px;font-weight:700;padding:5px 12px;border-radius:999px;letter-spacing:.5px;">NEW ENQUIRY</span></td>
          </tr></table>
          <div style="color:#e0e7ff;font-size:13px;margin-top:14px;">You have received a new enquiry{{ $enquiry->source ? ' via ' . ucfirst($enquiry->source) : '' }}.</div>
        </td></tr>

        <!-- Lead identity -->
        <tr><td style="padding:28px 32px 8px;">
          <table role="presentation"><tr>
            <td style="width:52px;vertical-align:top;">
              <div style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#6366f1,#4338ca);color:#fff;font-size:18px;font-weight:700;text-align:center;line-height:48px;">{{ strtoupper(mb_substr($enquiry->name,0,1)) }}</div>
            </td>
            <td style="padding-left:14px;vertical-align:top;">
              <div style="font-size:18px;font-weight:700;color:#0f172a;">{{ $enquiry->name }}</div>
              @if($enquiry->company_name)<div style="font-size:13px;color:#64748b;margin-top:2px;">{{ $enquiry->company_name }}</div>@endif
            </td>
          </tr></table>
        </td></tr>

        <!-- Details -->
        <tr><td style="padding:12px 32px;">
          <table role="presentation" width="100%" style="border-collapse:separate;border-spacing:0 8px;">
            @if($enquiry->email)
            <tr><td style="background:#f7f8fc;border-radius:10px;padding:12px 14px;">
              <div style="font-size:11px;text-transform:uppercase;letter-spacing:.6px;color:#94a3b8;">Email</div>
              <a href="mailto:{{ $enquiry->email }}" style="font-size:14px;color:#4f46e5;text-decoration:none;font-weight:600;">{{ $enquiry->email }}</a>
            </td></tr>
            @endif
            @if($enquiry->phone)
            <tr><td style="background:#f7f8fc;border-radius:10px;padding:12px 14px;">
              <div style="font-size:11px;text-transform:uppercase;letter-spacing:.6px;color:#94a3b8;">Phone</div>
              <a href="tel:{{ $enquiry->phone }}" style="font-size:14px;color:#0f172a;text-decoration:none;font-weight:600;">{{ $enquiry->phone }}</a>
            </td></tr>
            @endif
            @if($enquiry->subject)
            <tr><td style="background:#f7f8fc;border-radius:10px;padding:12px 14px;">
              <div style="font-size:11px;text-transform:uppercase;letter-spacing:.6px;color:#94a3b8;">Subject</div>
              <div style="font-size:14px;color:#0f172a;font-weight:600;">{{ $enquiry->subject }}</div>
            </td></tr>
            @endif
          </table>
        </td></tr>

        <!-- Message -->
        @if($enquiry->message)
        <tr><td style="padding:8px 32px 4px;">
          <div style="border-left:3px solid #6366f1;background:#f4f3ff;border-radius:8px;padding:14px 16px;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:.6px;color:#7c83a5;margin-bottom:6px;">Message</div>
            <div style="font-size:14px;color:#1f2937;line-height:1.6;">{{ $enquiry->message }}</div>
          </div>
        </td></tr>
        @endif

        <!-- CTA -->
        <tr><td style="padding:22px 32px 30px;" align="center">
          <a href="{{ rtrim(env('FRONTEND_URL','http://localhost:3000'),'/') }}/admin/login" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#4338ca);color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 30px;border-radius:10px;">Open in CRM &rarr;</a>
          <div style="font-size:12px;color:#94a3b8;margin-top:14px;">Log in to follow up and convert this enquiry into a lead.</div>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#0f172a;padding:18px 32px;text-align:center;">
          <div style="color:#94a3b8;font-size:12px;">WorkForcePro · All-in-one HRMS &amp; Office CRM</div>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
