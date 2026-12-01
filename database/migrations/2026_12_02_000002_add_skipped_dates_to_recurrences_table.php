<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Due dates the user chose not to pay this time ("no gym this month"). They stop counting
        // in the month's plan until restored.
        Schema::table('recurrences', function (Blueprint $table) {
            $table->json('skipped')->nullable()->after('ends_on');
        });
    }

    public function down(): void
    {
        Schema::table('recurrences', function (Blueprint $table) {
            $table->dropColumn('skipped');
        });
    }
};
