<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Per-company Firebase Cloud Messaging config. Entirely optional —
        // when inactive/unconfigured, push is a silent no-op (no errors).
        Schema::create('company_push_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('provider')->default('fcm');
            $table->string('project_id')->nullable();
            $table->text('service_account_json')->nullable(); // encrypted — FCM HTTP v1
            $table->text('server_key')->nullable();           // encrypted — legacy (fallback)
            $table->boolean('notify_new_lead')->default(true);
            $table->boolean('notify_approvals')->default(true);
            $table->boolean('is_active')->default(false);
            $table->timestamps();

            $table->unique('company_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_push_settings');
    }
};
