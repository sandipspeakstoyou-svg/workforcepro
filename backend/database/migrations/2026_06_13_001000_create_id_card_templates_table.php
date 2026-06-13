<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A small HR detail commonly printed on ID cards.
        Schema::table('employees', function (Blueprint $table) {
            $table->string('blood_group', 8)->nullable()->after('gender');
        });

        // Editable, per-company ID card template.
        Schema::create('id_card_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('name')->default('Default Template');
            $table->enum('orientation', ['portrait', 'landscape'])->default('portrait');

            // Theme
            $table->string('primary_color', 9)->default('#4f46e5');
            $table->string('secondary_color', 9)->default('#0f172a');
            $table->string('text_color', 9)->default('#0f172a');

            $table->boolean('show_photo')->default(true);
            $table->boolean('show_qr')->default(true);
            $table->boolean('show_logo')->default(true);

            // Which employee fields to print (ordered list of keys)
            $table->json('fields')->nullable();
            $table->string('footer_note')->nullable();
            $table->boolean('is_default')->default(true);

            $table->timestamps();

            $table->index('company_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('id_card_templates');
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn('blood_group');
        });
    }
};
