<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class SiteSetting extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'footer_links'    => 'array',
        'enable_chatbot'  => 'boolean',
        'enable_whatsapp' => 'boolean',
        'enable_call'     => 'boolean',
    ];

    /** The single CMS row (created with sensible defaults on first access). */
    public static function current(): self
    {
        return static::firstOrCreate(['id' => 1], [
            'site_name'       => 'WorkForcePro',
            'tagline'         => 'All-in-one HRMS & Office CRM',
            'contact_email'   => 'sandipspeakstoyou@gmail.com',
            'contact_phone'   => '+919123862657',
            'whatsapp_number' => '919123862657',
            'address'         => 'Kumaraswamy Layout, Bangalore, Karnataka, India',
            'business_hours'  => 'Mon–Sat, 9:30 AM – 6:30 PM IST',
            'meta_title'      => 'WorkForcePro — All-in-one HRMS & Office CRM',
            'meta_description'=> 'WorkForcePro is a premium multi-company HRMS + CRM: GPS attendance, leave, payroll with PF/ESIC/PT, projects, sales pipeline, ID cards and more.',
            'meta_keywords'   => 'HRMS, payroll software, GPS attendance, leave management, CRM, HR software India',
            'footer_about'    => 'The all-in-one HRMS platform — attendance, leave, payroll, projects and more, built for modern teams.',
            'copyright_text'  => 'WorkForcePro. All rights reserved.',
            'footer_links'    => [],
            'privacy_policy'  => '<p>Your privacy matters to us. This Privacy Policy explains how WorkForcePro collects, uses and protects your information. We process data securely, never sell it, and isolate every company\'s data.</p>',
            'terms'           => '<p>By using WorkForcePro you agree to these Terms of Service. Please use the platform lawfully and responsibly.</p>',
            'enable_chatbot'  => true,
            'enable_whatsapp' => true,
            'enable_call'     => true,
        ]);
    }

    public function logoUrl(): ?string
    {
        return $this->logo ? Storage::disk('public')->url($this->logo) : null;
    }

    /** Public-safe representation consumed by the marketing website. */
    public function toPublicArray(): array
    {
        return [
            'site_name'       => $this->site_name,
            'tagline'         => $this->tagline,
            'logo_url'        => $this->logoUrl(),
            'contact_email'   => $this->contact_email,
            'contact_phone'   => $this->contact_phone,
            'whatsapp_number' => $this->whatsapp_number,
            'address'         => $this->address,
            'business_hours'  => $this->business_hours,
            'social' => array_filter([
                'facebook'  => $this->facebook_url,
                'twitter'   => $this->twitter_url,
                'linkedin'  => $this->linkedin_url,
                'instagram' => $this->instagram_url,
                'youtube'   => $this->youtube_url,
            ]),
            'footer_about'  => $this->footer_about,
            'footer_links'  => $this->footer_links ?: [],
            'copyright_text' => $this->copyright_text,
            'privacy_policy' => $this->privacy_policy,
            'terms'         => $this->terms,
            'enable_chatbot'  => (bool) $this->enable_chatbot,
            'enable_whatsapp' => (bool) $this->enable_whatsapp,
            'enable_call'     => (bool) $this->enable_call,
            // SEO
            'meta_title'           => $this->meta_title,
            'meta_description'     => $this->meta_description,
            'meta_keywords'        => $this->meta_keywords,
            'og_image_url'         => $this->og_image ? Storage::disk('public')->url($this->og_image) : $this->logoUrl(),
            'google_analytics_id'  => $this->google_analytics_id,
            'search_console_id'    => $this->search_console_id,
        ];
    }
}
