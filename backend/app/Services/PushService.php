<?php

namespace App\Services;

use App\Models\Company;
use App\Models\CompanyPushSetting;
use App\Models\DeviceToken;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Firebase Cloud Messaging push notifications, configured per company.
 *
 * IMPORTANT: Push is entirely optional. When a company has not configured
 * Firebase (or it's inactive), every method is a SILENT no-op — it never
 * throws and never surfaces an error to the caller.
 */
class PushService
{
    /**
     * Send a push notification to all of a company's registered devices.
     * Returns the number of devices notified (0 when unconfigured).
     */
    public function sendToCompany(Company|int $company, string $title, string $body, array $data = []): int
    {
        try {
            $companyId = $company instanceof Company ? $company->id : $company;

            $settings = CompanyPushSetting::where('company_id', $companyId)->first();
            if (! $settings || ! $settings->is_active) {
                return 0; // not configured → silent no-op
            }

            $tokens = DeviceToken::where('company_id', $companyId)->pluck('token')->all();
            if (empty($tokens)) {
                return 0;
            }

            return $this->dispatch($settings, $tokens, $title, $body, $data);
        } catch (\Throwable $e) {
            Log::warning('[Push] notification failed: ' . $e->getMessage());
            return 0; // never propagate errors
        }
    }

    /** Verify a configuration can obtain credentials (for the "Test" button). */
    public function test(CompanyPushSetting $settings): array
    {
        try {
            if (! $settings->is_active) {
                return ['ok' => false, 'message' => 'Push is not active.'];
            }
            $token = $this->accessToken($settings);
            if ($token) {
                return ['ok' => true, 'message' => 'Firebase credentials are valid.'];
            }
            if ($settings->server_key) {
                return ['ok' => true, 'message' => 'Legacy server key configured.'];
            }
            return ['ok' => false, 'message' => 'Could not obtain Firebase credentials. Check the service account JSON.'];
        } catch (\Throwable $e) {
            return ['ok' => false, 'message' => 'Failed: ' . $e->getMessage()];
        }
    }

    protected function dispatch(CompanyPushSetting $settings, array $tokens, string $title, string $body, array $data): int
    {
        // Preferred: FCM HTTP v1 with a service account.
        $accessToken = $this->accessToken($settings);
        $projectId = $settings->project_id ?: $this->projectIdFromServiceAccount($settings);

        if ($accessToken && $projectId) {
            $sent = 0;
            foreach ($tokens as $token) {
                $res = Http::withToken($accessToken)
                    ->timeout(10)
                    ->post("https://fcm.googleapis.com/v1/projects/{$projectId}/messages:send", [
                        'message' => [
                            'token'        => $token,
                            'notification' => ['title' => $title, 'body' => $body],
                            'data'         => array_map('strval', $data),
                        ],
                    ]);
                if ($res->successful()) {
                    $sent++;
                }
            }
            return $sent;
        }

        // Fallback: legacy server key (deprecated, but still works for some projects).
        if ($settings->server_key) {
            $res = Http::withHeaders(['Authorization' => 'key=' . $settings->server_key])
                ->timeout(10)
                ->post('https://fcm.googleapis.com/fcm/send', [
                    'registration_ids' => $tokens,
                    'notification'     => ['title' => $title, 'body' => $body],
                    'data'             => $data,
                ]);
            return $res->successful() ? count($tokens) : 0;
        }

        return 0;
    }

    /** Obtain an OAuth2 access token from the service account (FCM v1). */
    protected function accessToken(CompanyPushSetting $settings): ?string
    {
        $json = $settings->service_account_json;
        if (! $json) {
            return null;
        }
        $sa = json_decode($json, true);
        if (! is_array($sa) || empty($sa['client_email']) || empty($sa['private_key'])) {
            return null;
        }

        $now = time();
        $claims = [
            'iss'   => $sa['client_email'],
            'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
            'aud'   => $sa['token_uri'] ?? 'https://oauth2.googleapis.com/token',
            'iat'   => $now,
            'exp'   => $now + 3600,
        ];

        $header = $this->b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $payload = $this->b64(json_encode($claims));
        $signingInput = $header . '.' . $payload;

        $signature = '';
        if (! openssl_sign($signingInput, $signature, $sa['private_key'], OPENSSL_ALGO_SHA256)) {
            return null;
        }
        $jwt = $signingInput . '.' . $this->b64($signature);

        $res = Http::asForm()->timeout(10)->post($sa['token_uri'] ?? 'https://oauth2.googleapis.com/token', [
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion'  => $jwt,
        ]);

        return $res->successful() ? ($res->json('access_token') ?: null) : null;
    }

    protected function projectIdFromServiceAccount(CompanyPushSetting $settings): ?string
    {
        $sa = json_decode((string) $settings->service_account_json, true);
        return $sa['project_id'] ?? null;
    }

    protected function b64(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
