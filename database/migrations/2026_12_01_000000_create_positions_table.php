<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A snapshot of what an investment account holds, as the broker reported it on `as_of`.
        // Each import replaces the account's whole snapshot.
        Schema::create('positions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('account_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->char('isin', 12);
            // Units and unit price keep the broker's precision; value is minor units like everywhere else.
            $table->decimal('units', 18, 6);
            $table->decimal('price', 18, 6);
            $table->bigInteger('value');
            $table->date('as_of');
            $table->timestamps();

            $table->unique(['account_id', 'isin']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('positions');
    }
};
