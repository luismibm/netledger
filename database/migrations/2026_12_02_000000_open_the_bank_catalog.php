<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Anyone can add a bank to the shared catalog now; remember who did.
        Schema::table('banks', function (Blueprint $table) {
            $table->foreignUuid('created_by')->nullable()->after('bic')->constrained('users')->nullOnDelete();
        });

        // "Santander" and "santander " are the same bank.
        DB::statement('CREATE UNIQUE INDEX banks_name_lower_unique ON banks (lower(trim(name)))');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS banks_name_lower_unique');

        Schema::table('banks', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
        });
    }
};
