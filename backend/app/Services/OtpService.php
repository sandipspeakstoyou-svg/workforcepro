<?php

namespace App\Services;

use App\Models\Otp;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * Generates, sends (dev: logs + returns), and verifies OTPs.
 * Honours expiry, resend cooldown, rate limiting and max attempts.
 */
class OtpService
{
    public function length(): int
    {
        return (int) env('OTP_LENGTH', 6);
    }

    public function devMode(): bool
    {
        return filter_var(env('OTP_DEV_MODE', true), FILTER_VALIDATE_BOOL);
    }

    /**
     * Issue an OTP for a user/identifier. Returns the plain code only in dev mode.
     *
     * @throws RuntimeException when cooldown not elapsed.
     */
    public function issue(User $user, string $identifier, string $purpose = 'login'): array
    {
        $channel = filter_var($identifier, FILTER_VALIDATE_EMAIL) ? 'email' : 'sms';

        // Resend cooldown: reuse the latest unverified OTP record for this identifier+purpose.
        $existing = Otp::where('identifier', $identifier)
            ->where('purpose', $purpose)
            ->whereNull('verified_at')
            ->latest()
            ->first();

        $cooldown = (int) env('OTP_RESEND_COOLDOWN_SECONDS', 60);
        if ($existing && $existing->last_sent_at && $existing->last_sent_at->diffInSeconds(now()) < $cooldown) {
            $wait = $cooldown - $existing->last_sent_at->diffInSeconds(now());
            throw new RuntimeException("Please wait {$wait}s before requesting another OTP.");
        }

        $code = str_pad((string) random_int(0, (10 ** $this->length()) - 1), $this->length(), '0', STR_PAD_LEFT);

        $otp = Otp::create([
            'company_id'  => $user->company_id,
            'user_id'     => $user->id,
            'identifier'  => $identifier,
            'channel'     => $channel,
            'purpose'     => $purpose,
            'code_hash'   => Hash::make($code),
            'attempts'    => 0,
            'expires_at'  => now()->addMinutes((int) env('OTP_EXPIRY_MINUTES', 10)),
            'last_sent_at' => now(),
        ]);

        $this->dispatch($otp, $code, $channel);

        $payload = [
            'otp_id'     => $otp->id,
            'channel'    => $channel,
            'expires_at' => $otp->expires_at->toIso8601String(),
        ];

        // Dev convenience: surface the OTP so it can be used without an SMS/email gateway.
        if ($this->devMode()) {
            $payload['dev_otp'] = $code;
        }

        return $payload;
    }

    /**
     * Verify a code for an identifier+purpose. Returns the matched User on success.
     *
     * @throws RuntimeException on invalid/expired/too-many-attempts.
     */
    public function verify(string $identifier, string $code, string $purpose = 'login'): User
    {
        $otp = Otp::where('identifier', $identifier)
            ->where('purpose', $purpose)
            ->whereNull('verified_at')
            ->latest()
            ->first();

        if (! $otp) {
            throw new RuntimeException('No OTP request found. Please request a new code.');
        }

        if ($otp->isExpired()) {
            throw new RuntimeException('OTP has expired. Please request a new code.');
        }

        $maxAttempts = (int) env('OTP_MAX_ATTEMPTS', 5);
        if ($otp->attempts >= $maxAttempts) {
            throw new RuntimeException('Too many incorrect attempts. Please request a new code.');
        }

        if (! Hash::check($code, $otp->code_hash)) {
            $otp->increment('attempts');
            throw new RuntimeException('Invalid OTP.');
        }

        $otp->update(['verified_at' => now()]);

        $user = $otp->user;
        if (! $user) {
            throw new RuntimeException('Account not found for this OTP.');
        }

        return $user;
    }

    /** Send the OTP. Dev mode logs it; production would call an SMS/email gateway. */
    protected function dispatch(Otp $otp, string $code, string $channel): void
    {
        Log::info("[OTP] {$channel} to {$otp->identifier} (purpose={$otp->purpose}): {$code}");
        // TODO production: dispatch SMS/email job here.
    }
}
