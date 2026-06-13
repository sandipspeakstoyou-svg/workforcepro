<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Overall contract value on the project (phases roll up to it).
        Schema::table('projects', function (Blueprint $table) {
            $table->decimal('contract_value', 14, 2)->default(0)->after('progress');
            $table->enum('payment_status', ['pending', 'partial', 'paid'])->default('pending')->after('contract_value');
        });

        // Payment phases / milestones / installments — the payment pipeline.
        Schema::create('project_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->string('title');                              // e.g. Advance, Milestone 1, Final
            $table->decimal('amount', 14, 2)->default(0);         // expected for this phase
            $table->decimal('received_amount', 14, 2)->default(0);
            $table->enum('status', ['pending', 'partial', 'paid'])->default('pending');
            $table->date('due_date')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->text('note')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['company_id', 'project_id']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_payments');
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn(['contract_value', 'payment_status']);
        });
    }
};
