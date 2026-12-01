<?php

namespace App\Models;

use App\Enums\Cadence;
use App\Enums\RecurrenceKind;
use Carbon\CarbonImmutable;
use Database\Factories\RecurrenceFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A plan for money that moves again and again: a salary, a subscription, a bill.
 *
 * @property RecurrenceKind $kind
 * @property Cadence $cadence
 * @property int $amount
 * @property CarbonImmutable $starts_on
 * @property CarbonImmutable|null $ends_on
 * @property list<string>|null $skipped Due dates (Y-m-d) set aside, not to be paid.
 */
#[Fillable(['user_id', 'account_id', 'category_id', 'to_account_id', 'kind', 'description', 'amount', 'cadence', 'starts_on', 'ends_on', 'skipped'])]
class Recurrence extends Model
{
    /** @use HasFactory<RecurrenceFactory> */
    use HasFactory, HasUuids;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'kind' => RecurrenceKind::class,
            'cadence' => Cadence::class,
            'amount' => 'integer',
            'starts_on' => 'immutable_date',
            'ends_on' => 'immutable_date',
            'skipped' => 'array',
        ];
    }

    /** Signed minor units of each due date. */
    public function expected(): int
    {
        return $this->kind->signed($this->amount);
    }

    /**
     * Due dates between two days, both included.
     *
     * @return list<CarbonImmutable>
     */
    public function dueDatesBetween(CarbonImmutable $from, CarbonImmutable $to): array
    {
        $last = $this->ends_on !== null && $this->ends_on->lt($to) ? $this->ends_on : $to;
        $dates = [];

        for ($n = 0; ($date = $this->cadence->nth($this->starts_on, $n))->lte($last); $n++) {
            if ($date->gte($from)) {
                $dates[] = $date;
            }
        }

        return $dates;
    }

    public function isSkipped(CarbonImmutable $dueOn): bool
    {
        return in_array($dueOn->toDateString(), $this->skipped ?? [], true);
    }

    /**
     * Set a due date aside, or bring it back.
     */
    public function skip(CarbonImmutable $dueOn, bool $skipped = true): void
    {
        $dates = array_values(array_diff($this->skipped ?? [], [$dueOn->toDateString()]));

        if ($skipped) {
            $dates[] = $dueOn->toDateString();
            sort($dates);
        }

        $this->update(['skipped' => $dates === [] ? null : $dates]);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Category, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** @return BelongsTo<Account, $this> */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    /** @return BelongsTo<Account, $this> */
    public function toAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'to_account_id');
    }

    /** @return HasMany<Transaction, $this> */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }
}
