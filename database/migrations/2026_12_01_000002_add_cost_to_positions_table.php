<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('positions', function (Blueprint $table) {
            // What went into this holding, minor units. Brokers' position exports do not carry it,
            // so it is entered by hand and kept across imports; null until then.
            $table->bigInteger('cost')->nullable()->after('value');
        });
    }

    public function down(): void
    {
        Schema::table('positions', function (Blueprint $table) {
            $table->dropColumn('cost');
        });
    }
};
