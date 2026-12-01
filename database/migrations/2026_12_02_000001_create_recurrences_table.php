<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // The plan: money expected to move again and again (a salary, a subscription, a bill).
        // Its due dates are computed, not stored; transactions that fulfil one point back here.
        Schema::create('recurrences', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('account_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 16);
            $table->string('description');
            // Positive minor units; the kind gives the sign.
            $table->bigInteger('amount');
            $table->string('cadence', 16);
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->timestamps();

            $table->index('user_id');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignUuid('recurrence_id')->nullable()->after('account_id')->constrained()->nullOnDelete();
            // The due date this transaction fulfils, which may differ from when it was paid.
            $table->date('due_on')->nullable()->after('recurrence_id');

            $table->unique(['recurrence_id', 'due_on']);
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropUnique(['recurrence_id', 'due_on']);
            $table->dropConstrainedForeignId('recurrence_id');
            $table->dropColumn('due_on');
        });

        Schema::dropIfExists('recurrences');
    }
};
