<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // PF settings — fully configurable per company, no hardcoded rates
        Schema::create('pf_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->decimal('employee_contribution', 5, 2)->default(12.00); // %
            $table->decimal('employer_contribution', 5, 2)->default(12.00); // %
            $table->decimal('eps_percentage', 5, 2)->default(8.33);         // % within employer
            $table->decimal('wage_ceiling', 12, 2)->default(15000);
            $table->boolean('cap_on_ceiling')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique('company_id');
        });

        // ESIC settings
        Schema::create('esic_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->decimal('employee_percentage', 5, 2)->default(0.75);
            $table->decimal('employer_percentage', 5, 2)->default(3.25);
            $table->decimal('eligibility_limit', 12, 2)->default(21000); // gross wage ceiling
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique('company_id');
        });

        // Professional Tax slabs (state based)
        Schema::create('pt_slabs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('state');
            $table->decimal('min_amount', 12, 2)->default(0);
            $table->decimal('max_amount', 12, 2)->nullable(); // null = and above
            $table->decimal('tax_amount', 12, 2)->default(0);
            $table->enum('gender', ['all', 'male', 'female'])->default('all');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['company_id', 'state']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pt_slabs');
        Schema::dropIfExists('esic_settings');
        Schema::dropIfExists('pf_settings');
    }
};
