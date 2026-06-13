<?php

namespace App\Http\Controllers\Api\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SiteSettingController extends Controller
{
    /** Full settings (Super Admin CMS editor). */
    public function show()
    {
        return ApiResponse::success(SiteSetting::current());
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'site_name'       => ['nullable', 'string', 'max:255'],
            'tagline'         => ['nullable', 'string', 'max:255'],
            'contact_email'   => ['nullable', 'email'],
            'contact_phone'   => ['nullable', 'string', 'max:40'],
            'whatsapp_number' => ['nullable', 'string', 'max:40'],
            'address'         => ['nullable', 'string'],
            'business_hours'  => ['nullable', 'string', 'max:255'],
            'facebook_url'    => ['nullable', 'string', 'max:255'],
            'twitter_url'     => ['nullable', 'string', 'max:255'],
            'linkedin_url'    => ['nullable', 'string', 'max:255'],
            'instagram_url'   => ['nullable', 'string', 'max:255'],
            'youtube_url'     => ['nullable', 'string', 'max:255'],
            'footer_about'    => ['nullable', 'string'],
            'footer_links'    => ['nullable', 'array'],
            'footer_links.*.label' => ['required_with:footer_links', 'string', 'max:100'],
            'footer_links.*.url'   => ['required_with:footer_links', 'string', 'max:255'],
            'copyright_text'  => ['nullable', 'string', 'max:255'],
            'privacy_policy'  => ['nullable', 'string'],
            'terms'           => ['nullable', 'string'],
            'enable_chatbot'  => ['nullable', 'boolean'],
            'enable_whatsapp' => ['nullable', 'boolean'],
            'enable_call'     => ['nullable', 'boolean'],
            // SEO
            'meta_title'          => ['nullable', 'string', 'max:255'],
            'meta_description'    => ['nullable', 'string', 'max:500'],
            'meta_keywords'       => ['nullable', 'string', 'max:500'],
            'google_analytics_id' => ['nullable', 'string', 'max:40'],
            'search_console_id'   => ['nullable', 'string', 'max:255'],
        ]);

        $settings = SiteSetting::current();
        $settings->update($data);

        return ApiResponse::success($settings->fresh(), 'Website content updated.');
    }

    public function uploadOgImage(Request $request)
    {
        $request->validate(['og_image' => ['required', 'image', 'max:3072']]);
        $settings = SiteSetting::current();
        if ($settings->og_image) {
            Storage::disk('public')->delete($settings->og_image);
        }
        $path = $request->file('og_image')->store('site', 'public');
        $settings->update(['og_image' => $path]);

        return ApiResponse::success([
            'og_image' => $path,
            'og_image_url' => Storage::disk('public')->url($path),
        ], 'Social share image updated.');
    }

    public function uploadLogo(Request $request)
    {
        $request->validate(['logo' => ['required', 'image', 'max:3072']]);
        $settings = SiteSetting::current();
        if ($settings->logo) {
            Storage::disk('public')->delete($settings->logo);
        }
        $path = $request->file('logo')->store('site', 'public');
        $settings->update(['logo' => $path]);

        return ApiResponse::success([
            'logo' => $path,
            'logo_url' => Storage::disk('public')->url($path),
        ], 'Site logo updated.');
    }
}
