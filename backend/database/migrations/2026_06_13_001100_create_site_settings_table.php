<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Singleton, platform-level website CMS managed by the Super Admin.
        Schema::create('site_settings', function (Blueprint $table) {
            $table->id();
            $table->string('site_name')->default('WorkForcePro');
            $table->string('tagline')->nullable();
            $table->string('logo')->nullable();           // optional override of bundled logo

            // Contact / floating buttons
            $table->string('contact_email')->nullable();
            $table->string('contact_phone')->nullable();
            $table->string('whatsapp_number')->nullable();
            $table->text('address')->nullable();
            $table->string('business_hours')->nullable();

            // Social links
            $table->string('facebook_url')->nullable();
            $table->string('twitter_url')->nullable();
            $table->string('linkedin_url')->nullable();
            $table->string('instagram_url')->nullable();
            $table->string('youtube_url')->nullable();

            // Footer / legal content
            $table->text('footer_about')->nullable();
            $table->json('footer_links')->nullable();      // [{label,url}]
            $table->string('copyright_text')->nullable();
            $table->longText('privacy_policy')->nullable(); // HTML
            $table->longText('terms')->nullable();          // HTML

            // SEO (managed by Super Admin, injected into the public site <head>)
            $table->string('meta_title')->nullable();
            $table->text('meta_description')->nullable();
            $table->string('meta_keywords')->nullable();
            $table->string('og_image')->nullable();              // social share image path
            $table->string('google_analytics_id')->nullable();   // GA4 measurement ID, e.g. G-XXXX
            $table->string('search_console_id')->nullable();     // Google site-verification token

            // Feature toggles
            $table->boolean('enable_chatbot')->default(true);
            $table->boolean('enable_whatsapp')->default(true);
            $table->boolean('enable_call')->default(true);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_settings');
    }
};
