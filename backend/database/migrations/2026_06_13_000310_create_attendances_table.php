<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->foreignId('shift_id')->nullable()->constrained('shifts')->nullOnDelete();
            $table->date('date');

            // Check-in
            $table->timestamp('check_in_at')->nullable();
            $table->decimal('check_in_lat', 10, 7)->nullable();
            $table->decimal('check_in_lng', 10, 7)->nullable();
            $table->unsignedInteger('check_in_distance')->nullable(); // meters from branch
            $table->enum('check_in_type', ['office', 'work_from_home', 'field_visit', 'outside'])->nullable();

            // Check-out
            $table->timestamp('check_out_at')->nullable();
            $table->decimal('check_out_lat', 10, 7)->nullable();
            $table->decimal('check_out_lng', 10, 7)->nullable();
            $table->unsignedInteger('check_out_distance')->nullable();
            $table->enum('check_out_type', ['office', 'work_from_home', 'field_visit', 'outside'])->nullable();

            $table->unsignedInteger('worked_minutes')->default(0);
            $table->enum('status', ['present', 'absent', 'half_day', 'leave', 'holiday', 'weekend'])->default('present');
            $table->boolean('is_late')->default(false);
            $table->boolean('is_early_leaving')->default(false);

            // Manual / regularization
            $table->boolean('is_manual')->default(false);
            $table->enum('regularization_status', ['none', 'pending', 'approved', 'rejected'])->default('none');
            $table->text('regularization_reason')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();

            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['employee_id', 'date']);
            $table->index(['company_id', 'date']);
            $table->index(['company_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendances');
    }
};
