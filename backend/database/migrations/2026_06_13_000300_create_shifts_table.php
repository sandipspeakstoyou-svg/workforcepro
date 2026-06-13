<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shifts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('name')->default('General');
            $table->time('start_time')->default('09:30:00');
            $table->time('end_time')->default('18:30:00');
            $table->unsignedInteger('grace_minutes')->default(15);     // late grace
            $table->unsignedInteger('half_day_minutes')->default(240); // min worked for half day
            $table->unsignedInteger('full_day_minutes')->default(480); // min worked for full day
            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['company_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shifts');
    }
};
