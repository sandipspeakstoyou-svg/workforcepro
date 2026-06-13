<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('holidays', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->date('date');
            $table->string('name');
            $table->enum('type', ['public', 'optional'])->default('public');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['company_id', 'date']);
        });

        // Track monthly leave accrual so it's credited once per month (idempotent).
        Schema::table('leave_balances', function (Blueprint $table) {
            $table->string('last_accrued_month', 7)->nullable()->after('pending'); // YYYY-MM
        });
    }

    public function down(): void
    {
        Schema::table('leave_balances', function (Blueprint $table) {
            $table->dropColumn('last_accrued_month');
        });
        Schema::dropIfExists('holidays');
    }
};
