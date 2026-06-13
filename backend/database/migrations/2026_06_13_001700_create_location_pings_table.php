<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Field-staff live location trail — one row per 5-minute GPS ping.
        Schema::create('location_pings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->float('accuracy')->nullable();          // GPS accuracy in metres
            $table->unsignedTinyInteger('battery')->nullable(); // optional device battery %
            $table->string('address')->nullable();          // optional reverse-geocoded label
            $table->timestamp('recorded_at');               // device timestamp of the fix
            $table->timestamps();

            $table->index(['company_id', 'employee_id', 'recorded_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('location_pings');
    }
};
