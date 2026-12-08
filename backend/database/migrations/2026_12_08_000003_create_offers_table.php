<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->foreignId('seller_id')->constrained()->restrictOnDelete();
            $table->bigInteger('price_minor');
            $table->string('currency_code', 3)->default('EUR');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['product_id', 'seller_id']);
            $table->index('seller_id');
        });

        DB::statement('ALTER TABLE offers ADD CONSTRAINT offers_price_minor_positive CHECK (price_minor > 0)');
        DB::statement("ALTER TABLE offers ADD CONSTRAINT offers_currency_code_check CHECK (currency_code = 'EUR')");
    }

    public function down(): void
    {
        Schema::dropIfExists('offers');
    }
};
