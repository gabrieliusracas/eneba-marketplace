<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('digital_key_id')->unique()->constrained()->restrictOnDelete();
            $table->bigInteger('unit_price_minor');
            $table->timestamp('created_at')->useCurrent();

            $table->index('order_id');
        });

        DB::statement('ALTER TABLE order_items ADD CONSTRAINT order_items_unit_price_minor_positive CHECK (unit_price_minor > 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
    }
};
