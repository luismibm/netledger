<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Daily value history of an investment account, as the broker reports it.
        Schema::create('valuations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('account_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            // Minor units: market value, net contributions to date, and the gain the broker reports
            // (value - contributions + withholdings).
            $table->bigInteger('value');
            $table->bigInteger('contributed');
            $table->bigInteger('gain');
            // Time-weighted performance, base 100 at the start: contributions do not move it.
            $table->decimal('index', 12, 4);
            $table->timestamps();

            $table->unique(['account_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('valuations');
    }
};
