<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('homepage_sections', function (Blueprint $table) {
            $table->id();
            $table->string('type');
            $table->string('title');
            $table->string('subtitle')->nullable();
            $table->text('image_url');
            $table->text('target_url');
            $table->integer('position');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        DB::statement("ALTER TABLE homepage_sections ADD CONSTRAINT homepage_sections_type_check CHECK (type = 'banner')");
        DB::statement('ALTER TABLE homepage_sections ADD CONSTRAINT homepage_sections_position_nonnegative CHECK (position >= 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('homepage_sections');
    }
};
