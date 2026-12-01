<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * What an investment account was worth on a given day.
 *
 * @property Carbon $date
 * @property int $value
 * @property int $contributed
 * @property int $gain
 * @property numeric-string $index
 */
#[Fillable(['account_id', 'date', 'value', 'contributed', 'gain', 'index'])]
class Valuation extends Model
{
    use HasUuids;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'date' => 'date:Y-m-d',
            'value' => 'integer',
            'contributed' => 'integer',
            'gain' => 'integer',
            'index' => 'decimal:4',
        ];
    }

    /** @return BelongsTo<Account, $this> */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }
}
