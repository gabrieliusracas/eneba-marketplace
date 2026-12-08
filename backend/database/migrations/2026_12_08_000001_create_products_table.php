<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('platform');
            $table->string('region');
            $table->text('image_url');
            $table->text('activation_instructions')->nullable();
            $table->timestamps();

            $table->index(['platform', 'region']);
        });

        DB::statement("ALTER TABLE products ADD CONSTRAINT products_platform_check CHECK (platform IN ('steam', 'xbox', 'playstation', 'nintendo_switch'))");
        DB::statement("ALTER TABLE products ADD CONSTRAINT products_region_check CHECK (region IN ('global', 'europe'))");

        DB::statement('CREATE EXTENSION IF NOT EXISTS pg_trgm');
        DB::statement('CREATE INDEX products_name_trgm_idx ON products USING gin (name gin_trgm_ops)');
    }

    public function down(): void
    {
        // Other tables may also use pg_trgm, so rollback leaves the extension installed.
        Schema::dropIfExists('products');
    }
};
