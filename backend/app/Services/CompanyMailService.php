<?php

namespace App\Services;

use App\Mail\EnquiryLeadMail;
use App\Mail\WelcomeLoginMail;
use App\Models\Company;
use App\Models\CompanyMailSetting;
use App\Models\Enquiry;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * Sends mail through a COMPANY's own SMTP settings (configured at runtime),
 * so each tenant receives its leads in its own mailbox.
 */
class CompanyMailService
{
    /** Configure and return the runtime mailer name, or null if not usable. */
    protected function bootMailer(CompanyMailSetting $s): ?string
    {
        if (! $s->is_active || ! $s->host) {
            return null;
        }

        config([
            'mail.mailers.tenant' => [
                'transport'  => 'smtp',
                'host'       => $s->host,
                'port'       => $s->port ?: 587,
                'username'   => $s->username,
                'password'   => $s->password,
                'encryption' => $s->encryption ?: null,
                'timeout'    => 10,
            ],
        ]);

        return 'tenant';
    }

    /** Notify the company about a new enquiry/lead. Never throws. */
    public function sendLeadNotification(Enquiry $enquiry): bool
    {
        $settings = CompanyMailSetting::where('company_id', $enquiry->company_id)->first();
        if (! $settings || ! $settings->notify_on_enquiry) {
            return false;
        }

        $mailer = $this->bootMailer($settings);
        $recipients = $settings->recipients();
        if (! $mailer || empty($recipients)) {
            return false;
        }

        try {
            Mail::mailer($mailer)
                ->to($recipients)
                ->send(new EnquiryLeadMail($enquiry, $settings->from_address, $settings->from_name));
            return true;
        } catch (\Throwable $e) {
            Log::warning('[CompanyMail] lead notification failed: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Email portal credentials to a newly-provisioned user via the company SMTP.
     * Returns true if sent; false (silently) if SMTP isn't configured.
     */
    public function sendCredentials(User $user, string $plainPassword): bool
    {
        if (! $user->email || ! $user->company) {
            return false;
        }
        $settings = CompanyMailSetting::where('company_id', $user->company_id)->first();
        $mailer = $settings ? $this->bootMailer($settings) : null;
        if (! $mailer) {
            return false; // no company SMTP → caller still shows credentials in UI
        }

        try {
            Mail::mailer($mailer)->to($user->email)->send(new WelcomeLoginMail(
                name: $user->name,
                companyName: $user->company->name,
                companyCode: $user->company->company_code,
                identifier: $user->email ?: $user->mobile,
                password: $plainPassword,
                loginUrl: rtrim(env('FRONTEND_URL', 'http://localhost:3000'), '/') . '/admin/login',
                fromAddress: $settings->from_address,
                fromName: $settings->from_name,
            ));
            return true;
        } catch (\Throwable $e) {
            Log::warning('[CompanyMail] credentials email failed: ' . $e->getMessage());
            return false;
        }
    }

    /** Send a test email to verify a company's SMTP configuration. */
    public function sendTest(CompanyMailSetting $settings, string $to): array
    {
        $mailer = $this->bootMailer($settings);
        if (! $mailer) {
            return ['ok' => false, 'message' => 'SMTP is not active or host is missing.'];
        }

        try {
            Mail::mailer($mailer)->html(
                '<p>This is a test email from <strong>WorkForcePro</strong>. Your SMTP settings are working correctly.</p>',
                function ($m) use ($to, $settings) {
                    $m->to($to)->subject('WorkForcePro — SMTP Test');
                    if ($settings->from_address) {
                        $m->from($settings->from_address, $settings->from_name ?: 'WorkForcePro');
                    }
                }
            );
            return ['ok' => true, 'message' => "Test email sent to {$to}."];
        } catch (\Throwable $e) {
            return ['ok' => false, 'message' => 'Failed: ' . $e->getMessage()];
        }
    }
}
