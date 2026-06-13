<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Website enquiries → CRM leads (Office CRM for the marketing team).
        Schema::create('enquiries', function (Blueprint $table) {
            $table->id();
            // NULL = platform-level enquiry (public website → Super Admin).
            // Non-null = a tenant company's own CRM lead.
            $table->foreignId('company_id')->nullable()->constrained('companies')->cascadeOnDelete();

            // Captured from the public website contact form (or entered manually).
            $table->string('name');
            $table->string('email')->nullable();
            $table->string('phone', 20)->nullable();
            $table->string('company_name')->nullable();
            $table->string('subject')->nullable();
            $table->text('message')->nullable();
            $table->string('source')->default('website'); // website | manual | referral | campaign

            // Lead pipeline (8-stage). An enquiry becomes a lead when is_lead=true.
            $table->boolean('is_lead')->default(false);
            $table->enum('status', [
                'new', 'contacted', 'follow_up', 'qualified',
                'proposal_sent', 'negotiation', 'won', 'lost',
            ])->default('new');

            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('estimated_value', 12, 2)->nullable();
            $table->date('next_follow_up_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('converted_at')->nullable(); // marked as lead
            $table->timestamp('closed_at')->nullable();     // won/lost

            $table->timestamps();

            $table->index(['company_id', 'status']);
            $table->index(['company_id', 'is_lead']);
            $table->index(['company_id', 'assigned_to']);
        });

        // Call logs / activity timeline on a lead.
        Schema::create('lead_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->nullable()->constrained('companies')->cascadeOnDelete();
            $table->foreignId('enquiry_id')->constrained('enquiries')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();

            $table->enum('type', ['call', 'email', 'meeting', 'note', 'status_change', 'whatsapp'])->default('call');
            $table->enum('outcome', ['connected', 'no_answer', 'busy', 'switched_off', 'wrong_number', 'interested', 'not_interested', 'na'])->default('na');
            $table->text('note')->nullable();
            $table->string('from_status')->nullable();
            $table->string('to_status')->nullable();
            $table->date('next_follow_up_at')->nullable();

            $table->timestamps();

            $table->index(['company_id', 'enquiry_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lead_activities');
        Schema::dropIfExists('enquiries');
    }
};
