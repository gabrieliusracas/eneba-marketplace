<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->bigInteger('total_minor');
            $table->string('currency_code', 3)->default('EUR');
            $table->string('idempotency_key');
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['user_id', 'idempotency_key']);
            $table->index(['user_id', 'created_at']);
        });

        DB::statement('ALTER TABLE orders ADD CONSTRAINT orders_total_minor_positive CHECK (total_minor > 0)');
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_currency_code_check CHECK (currency_code = 'EUR')");
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
