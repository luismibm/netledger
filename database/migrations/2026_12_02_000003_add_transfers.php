<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Money moved between the user's own accounts: two legs (out of one, into the other)
        // sharing a transfer_id. They move balances but are neither income nor spending.
        Schema::table('transactions', function (Blueprint $table) {
            $table->uuid('transfer_id')->nullable()->after('due_on')->index();
        });

        // A recurring transfer (e.g. the monthly contribution to a portfolio) names where it goes.
        Schema::table('recurrences', function (Blueprint $table) {
            $table->foreignUuid('to_account_id')->nullable()->after('account_id')->constrained('accounts')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('recurrences', function (Blueprint $table) {
            $table->dropConstrainedForeignId('to_account_id');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn('transfer_id');
        });
    }
};
