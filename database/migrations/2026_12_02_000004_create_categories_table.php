<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Categories are the user's own data, not a fixed list: each user names theirs.
        Schema::create('categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('color', 7)->nullable();
            $table->timestamps();
        });

        DB::statement('CREATE UNIQUE INDEX categories_user_name_unique ON categories (user_id, lower(trim(name)))');

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignUuid('category_id')->nullable()->after('account_id')->constrained()->nullOnDelete();
        });

        Schema::table('recurrences', function (Blueprint $table) {
            $table->foreignUuid('category_id')->nullable()->after('account_id')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('recurrences', function (Blueprint $table) {
            $table->dropConstrainedForeignId('category_id');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('category_id');
        });

        Schema::dropIfExists('categories');
    }
};
