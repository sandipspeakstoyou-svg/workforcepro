<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_updates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $table->foreignId('task_id')->nullable()->constrained('tasks')->nullOnDelete();
            $table->date('date');

            $table->text('work_completed');
            $table->decimal('hours_worked', 5, 2)->default(0);
            $table->text('challenges')->nullable();
            $table->text('blockers')->nullable();
            $table->text('tomorrow_plan')->nullable();
            $table->json('attachments')->nullable();

            // Workflow: Employee -> Coordinator -> Manager
            $table->enum('status', ['submitted', 'coordinator_reviewed', 'manager_approved', 'rejected'])->default('submitted');
            $table->foreignId('coordinator_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('coordinator_reviewed_at')->nullable();
            $table->text('coordinator_remarks')->nullable();
            $table->foreignId('manager_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('manager_approved_at')->nullable();
            $table->text('manager_remarks')->nullable();

            $table->timestamps();

            $table->index(['company_id', 'date']);
            $table->index(['employee_id', 'date']);
            $table->index(['company_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_updates');
    }
};
