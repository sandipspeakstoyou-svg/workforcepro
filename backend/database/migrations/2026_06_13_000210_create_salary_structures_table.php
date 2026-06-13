<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salary_structures', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->decimal('ctc', 12, 2)->default(0);          // annual CTC
            $table->decimal('gross_monthly', 12, 2)->default(0);
            $table->date('effective_from')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['company_id', 'employee_id', 'is_active']);
        });

        Schema::create('salary_components', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('salary_structure_id')->constrained('salary_structures')->cascadeOnDelete();
            $table->string('name');                              // Basic, HRA, Special Allowance, etc.
            $table->enum('type', ['earning', 'deduction']);
            $table->enum('calculation', ['fixed', 'percentage_of_basic', 'percentage_of_gross'])->default('fixed');
            $table->decimal('value', 12, 2)->default(0);         // amount or percent
            $table->boolean('is_taxable')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index('salary_structure_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salary_components');
        Schema::dropIfExists('salary_structures');
    }
};
