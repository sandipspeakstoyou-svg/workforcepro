<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Per-company SMTP so each tenant receives its leads via its own mailbox.
        Schema::create('company_mail_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('host')->nullable();
            $table->unsignedInteger('port')->default(587);
            $table->string('username')->nullable();
            $table->text('password')->nullable();           // encrypted cast
            $table->string('encryption', 10)->nullable();   // tls | ssl | null
            $table->string('from_address')->nullable();
            $table->string('from_name')->nullable();
            $table->text('notify_emails')->nullable();       // comma-separated recipients for new leads
            $table->boolean('notify_on_enquiry')->default(true);
            $table->boolean('is_active')->default(false);
            $table->timestamps();

            $table->unique('company_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_mail_settings');
    }
};
