<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Each purchase of a fund: when, how many units and what it cost. Lots belong to the
        // account and the ISIN, not to a position, so they survive re-importing positions.
        Schema::create('lots', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('account_id')->constrained()->cascadeOnDelete();
            $table->char('isin', 12);
            $table->date('date');
            $table->decimal('units', 18, 6);
            // Minor units.
            $table->bigInteger('cost');
            $table->timestamps();

            $table->index(['account_id', 'isin', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lots');
    }
};
