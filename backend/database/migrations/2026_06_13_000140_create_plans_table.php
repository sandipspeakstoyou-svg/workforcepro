<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Platform-level subscription plans (owned by super admin, not tenant-scoped)
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();

            $table->decimal('monthly_price', 12, 2)->default(0);
            $table->decimal('yearly_price', 12, 2)->default(0);

            // Limits
            $table->unsignedInteger('employee_limit')->default(10);
            $table->unsignedInteger('branch_limit')->default(1);
            $table->unsignedInteger('storage_limit_mb')->default(1024);

            // Feature flags
            $table->boolean('payroll_enabled')->default(false);
            $table->boolean('attendance_enabled')->default(true);
            $table->boolean('leave_enabled')->default(true);
            $table->boolean('pf_enabled')->default(false);
            $table->boolean('esic_enabled')->default(false);
            $table->boolean('pt_enabled')->default(false);
            $table->boolean('project_management_enabled')->default(false);
            $table->boolean('daily_updates_enabled')->default(false);
            $table->boolean('productivity_tracking_enabled')->default(false);

            $table->unsignedInteger('trial_days')->default(14);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);

            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plans');
    }
};
