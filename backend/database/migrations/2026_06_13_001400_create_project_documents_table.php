<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Project scope docs, MOMs, enhancement docs — many per project, date-wise.
        Schema::create('project_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->enum('type', ['scope', 'mom', 'enhancement', 'other'])->default('other');
            $table->string('title');
            $table->text('notes')->nullable();           // MOM body (text-only documents)
            $table->date('doc_date');
            $table->string('file_path')->nullable();     // null for text MOMs; PDF path otherwise
            $table->string('original_name')->nullable();
            $table->string('mime_type')->nullable();
            $table->unsignedBigInteger('size')->nullable();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['company_id', 'project_id', 'type']);
            $table->index('doc_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('project_documents');
    }
};
