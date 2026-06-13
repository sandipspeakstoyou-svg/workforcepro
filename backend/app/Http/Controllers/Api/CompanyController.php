<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompanyMailSetting;
use App\Models\CompanyPushSetting;
use App\Models\IdCardTemplate;
use App\Services\CompanyMailService;
use App\Services\PushService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class CompanyController extends Controller
{
    // ---- Company profile & logo ----------------------------------------

    public function profile(Request $request)
    {
        return ApiResponse::success($request->user()->company);
    }

    public function updateProfile(Request $request)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }
        $data = $request->validate([
            'name'       => ['sometimes', 'required', 'string', 'max:255'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'mobile'     => ['nullable', 'string', 'max:20'],
            'email'      => ['nullable', 'email'],
            'address'    => ['nullable', 'string'],
            'gst_number' => ['nullable', 'string', 'max:20'],
            'industry'   => ['nullable', 'string', 'max:255'],
            'timezone'   => ['nullable', 'string', 'max:64'],
            'currency'   => ['nullable', 'string', 'max:8'],
            'latitude'   => ['nullable', 'numeric', 'between:-90,90'],
            'longitude'  => ['nullable', 'numeric', 'between:-180,180'],
        ]);
        $company = $request->user()->company;
        $company->update($data);
        return ApiResponse::success($company->fresh(), 'Company profile updated.');
    }

    public function uploadLogo(Request $request)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }
        $request->validate(['logo' => ['required', 'image', 'max:3072']]);

        $company = $request->user()->company;
        if ($company->logo) {
            Storage::disk('public')->delete($company->logo);
        }
        $path = $request->file('logo')->store("logos/{$company->id}", 'public');
        $company->update(['logo' => $path]);

        return ApiResponse::success([
            'logo' => $path,
            'logo_url' => Storage::disk('public')->url($path),
        ], 'Logo updated.');
    }

    // ---- SMTP (per-company mail) ----------------------------------------

    public function mailSettings(Request $request)
    {
        $s = CompanyMailSetting::firstOrNew(['company_id' => $request->user()->company_id]);
        return ApiResponse::success($this->maskMail($s));
    }

    public function updateMailSettings(Request $request)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }
        $data = $request->validate([
            'host'         => ['nullable', 'string', 'max:255'],
            'port'         => ['nullable', 'integer', 'between:1,65535'],
            'username'     => ['nullable', 'string', 'max:255'],
            'password'     => ['nullable', 'string'],
            'encryption'   => ['nullable', Rule::in(['tls', 'ssl', ''])],
            'from_address' => ['nullable', 'email'],
            'from_name'    => ['nullable', 'string', 'max:255'],
            'notify_emails' => ['nullable', 'string'],
            'notify_on_enquiry' => ['nullable', 'boolean'],
            'is_active'    => ['nullable', 'boolean'],
        ]);

        $s = CompanyMailSetting::firstOrNew(['company_id' => $request->user()->company_id]);
        // Keep existing password if not re-supplied.
        if (empty($data['password'])) {
            unset($data['password']);
        }
        $s->fill($data);
        $s->company_id = $request->user()->company_id;
        $s->save();

        return ApiResponse::success($this->maskMail($s->fresh()), 'Mail settings saved.');
    }

    public function testMail(Request $request, CompanyMailService $mail)
    {
        $data = $request->validate(['to' => ['required', 'email']]);
        $s = CompanyMailSetting::where('company_id', $request->user()->company_id)->first();
        if (! $s) {
            return ApiResponse::error('Configure SMTP first.', 422);
        }
        $result = $mail->sendTest($s, $data['to']);
        return $result['ok'] ? ApiResponse::success(null, $result['message']) : ApiResponse::error($result['message'], 422);
    }

    // ---- Firebase (per-company push) ------------------------------------

    public function pushSettings(Request $request)
    {
        $s = CompanyPushSetting::firstOrNew(['company_id' => $request->user()->company_id]);
        return ApiResponse::success($this->maskPush($s));
    }

    public function updatePushSettings(Request $request)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }
        $data = $request->validate([
            'project_id'           => ['nullable', 'string', 'max:255'],
            'service_account_json' => ['nullable', 'string'],
            'server_key'           => ['nullable', 'string'],
            'notify_new_lead'      => ['nullable', 'boolean'],
            'notify_approvals'     => ['nullable', 'boolean'],
            'is_active'            => ['nullable', 'boolean'],
        ]);

        if (! empty($data['service_account_json'])) {
            json_decode($data['service_account_json']);
            if (json_last_error() !== JSON_ERROR_NONE) {
                return ApiResponse::validationError(['service_account_json' => ['Must be valid JSON.']]);
            }
        } else {
            unset($data['service_account_json']);
        }
        if (empty($data['server_key'])) {
            unset($data['server_key']);
        }

        $s = CompanyPushSetting::firstOrNew(['company_id' => $request->user()->company_id]);
        $s->fill($data);
        $s->company_id = $request->user()->company_id;
        $s->save();

        return ApiResponse::success($this->maskPush($s->fresh()), 'Push settings saved.');
    }

    public function testPush(Request $request, PushService $push)
    {
        $s = CompanyPushSetting::where('company_id', $request->user()->company_id)->first();
        if (! $s) {
            return ApiResponse::error('Configure Firebase first.', 422);
        }
        $result = $push->test($s);
        return $result['ok'] ? ApiResponse::success(null, $result['message']) : ApiResponse::error($result['message'], 422);
    }

    // ---- ID card template ----------------------------------------------

    public function idCardTemplate(Request $request)
    {
        $t = IdCardTemplate::firstOrCreate(
            ['company_id' => $request->user()->company_id],
            ['fields' => IdCardTemplate::defaultFields()]
        );
        return ApiResponse::success($t + ['available_fields' => IdCardTemplate::AVAILABLE_FIELDS]);
    }

    public function updateIdCardTemplate(Request $request)
    {
        if (! $request->user()->can('settings.update')) {
            return ApiResponse::forbidden();
        }
        $data = $request->validate([
            'name'            => ['nullable', 'string', 'max:255'],
            'orientation'     => ['required', Rule::in(['portrait', 'landscape'])],
            'primary_color'   => ['nullable', 'string', 'max:9'],
            'secondary_color' => ['nullable', 'string', 'max:9'],
            'text_color'      => ['nullable', 'string', 'max:9'],
            'show_photo'      => ['nullable', 'boolean'],
            'show_qr'         => ['nullable', 'boolean'],
            'show_logo'       => ['nullable', 'boolean'],
            'fields'          => ['nullable', 'array'],
            'fields.*'        => [Rule::in(IdCardTemplate::AVAILABLE_FIELDS)],
            'footer_note'     => ['nullable', 'string', 'max:255'],
        ]);

        $t = IdCardTemplate::firstOrNew(['company_id' => $request->user()->company_id]);
        $t->fill($data);
        $t->company_id = $request->user()->company_id;
        $t->save();

        return ApiResponse::success($t->fresh(), 'ID card template saved.');
    }

    // ---- helpers --------------------------------------------------------

    protected function maskMail(CompanyMailSetting $s): array
    {
        return [
            'host' => $s->host, 'port' => $s->port, 'username' => $s->username,
            'encryption' => $s->encryption, 'from_address' => $s->from_address,
            'from_name' => $s->from_name, 'notify_emails' => $s->notify_emails,
            'notify_on_enquiry' => (bool) $s->notify_on_enquiry, 'is_active' => (bool) $s->is_active,
            'has_password' => ! empty($s->getAttributes()['password'] ?? null),
        ];
    }

    protected function maskPush(CompanyPushSetting $s): array
    {
        return [
            'project_id' => $s->project_id,
            'notify_new_lead' => (bool) ($s->notify_new_lead ?? true),
            'notify_approvals' => (bool) ($s->notify_approvals ?? true),
            'is_active' => (bool) $s->is_active,
            'has_service_account' => ! empty($s->getAttributes()['service_account_json'] ?? null),
            'has_server_key' => ! empty($s->getAttributes()['server_key'] ?? null),
        ];
    }
}
