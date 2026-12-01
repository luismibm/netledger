<?php

namespace App\Models;

use Database\Factories\AccountFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['user_id', 'bank_id', 'name', 'currency', 'iban', 'opening_balance'])]
class Account extends Model
{
    /** @use HasFactory<AccountFactory> */
    use HasFactory, HasUuids;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'opening_balance' => 'integer',
            'transactions_total' => 'integer',
            'positions_value' => 'integer',
        ];
    }

    /**
     * Load the sums `balance` and `book_balance` are built from.
     *
     * @param  Builder<Account>  $query
     */
    #[Scope]
    protected function withBalances(Builder $query): void
    {
        $query->withSum('transactions as transactions_total', 'amount')
            ->withSum('positions as positions_value', 'value');
    }

    /**
     * Opening balance plus every transaction: what the ledger says. For an
     * investment account it is the net amount contributed. Needs the
     * `transactions_total` sum loaded, see `withBalances()`.
     *
     * @return Attribute<int, never>
     */
    protected function bookBalance(): Attribute
    {
        return Attribute::get(fn (): int => $this->opening_balance + (int) ($this->getAttribute('transactions_total') ?? 0));
    }

    /**
     * What the account is worth today: the market value of its positions when
     * it holds any, otherwise its book balance. Needs `withBalances()`.
     *
     * @return Attribute<int, never>
     */
    protected function balance(): Attribute
    {
        return Attribute::get(function (): int {
            $positionsValue = $this->getAttribute('positions_value');

            return $positionsValue === null ? $this->book_balance : (int) $positionsValue;
        });
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Bank, $this> */
    public function bank(): BelongsTo
    {
        return $this->belongsTo(Bank::class);
    }

    /** @return HasMany<Transaction, $this> */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    /** @return HasMany<Position, $this> */
    public function positions(): HasMany
    {
        return $this->hasMany(Position::class);
    }

    /** @return HasMany<Lot, $this> */
    public function lots(): HasMany
    {
        return $this->hasMany(Lot::class);
    }

    /** @return HasMany<Valuation, $this> */
    public function valuations(): HasMany
    {
        return $this->hasMany(Valuation::class);
    }
}
