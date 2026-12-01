<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\BankController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InvestmentController;
use App\Http\Controllers\PositionController;
use App\Http\Controllers\RecurrenceController;
use App\Http\Controllers\TransactionController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::resource('transactions', TransactionController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::resource('categories', CategoryController::class)->only(['update', 'destroy']);
    Route::resource('recurrences', RecurrenceController::class)->only(['store', 'update', 'destroy']);
    Route::post('recurrences/{recurrence}/confirm', [RecurrenceController::class, 'confirm'])->name('recurrences.confirm');
    Route::post('recurrences/{recurrence}/skip', [RecurrenceController::class, 'skip'])->name('recurrences.skip');
    Route::delete('recurrences/{recurrence}/skip', [RecurrenceController::class, 'restore'])->name('recurrences.restore');
    Route::resource('accounts', AccountController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::get('banks/search', [BankController::class, 'search'])->name('banks.search');
    Route::resource('banks', BankController::class)->only(['store', 'update', 'destroy']);

    Route::get('investments', [InvestmentController::class, 'index'])->name('investments.index');
    Route::post('investments/import', [InvestmentController::class, 'import'])->name('investments.import');
    Route::patch('positions/{position}', [PositionController::class, 'update'])->name('positions.update');
});

require __DIR__.'/settings.php';
