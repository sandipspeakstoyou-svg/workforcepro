<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; background:#f6f7fb; margin:0; padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e9edf3;">
    <div style="background:#4f46e5;color:#fff;padding:20px 24px;">
      <h2 style="margin:0;font-size:18px;">Welcome to {{ $companyName }}</h2>
      <p style="margin:4px 0 0;opacity:.85;font-size:13px;">Your employee portal is ready</p>
    </div>
    <div style="padding:24px;color:#1f2937;font-size:14px;">
      <p>Hi {{ $name }},</p>
      <p>Your portal account has been created. Use the credentials below to sign in:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f6f7fb;border-radius:8px;">
        <tr><td style="padding:10px 14px;color:#6b7280;width:120px;">Company ID</td><td style="padding:10px 14px;font-weight:700;font-family:monospace;">{{ $companyCode }}</td></tr>
        <tr><td style="padding:10px 14px;color:#6b7280;">Login</td><td style="padding:10px 14px;font-weight:600;">{{ $identifier }}</td></tr>
        <tr><td style="padding:10px 14px;color:#6b7280;">Password</td><td style="padding:10px 14px;font-weight:700;font-family:monospace;">{{ $password }}</td></tr>
      </table>
      <p style="text-align:center;margin:22px 0;">
        <a href="{{ $loginUrl }}" style="background:#4f46e5;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600;display:inline-block;">Sign in to your portal</a>
      </p>
      <p style="color:#9ca3af;font-size:12px;">For your security, please change your password after your first login. You can also sign in using a one-time password (OTP) sent to your email or mobile.</p>
    </div>
  </div>
</body>
</html>
