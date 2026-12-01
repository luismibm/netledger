<?php

namespace App\Models;

use Database\Factories\PositionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A holding inside an investment account (e.g. one fund at Indexa Capital).
 */
#[Fillable(['account_id', 'name', 'isin', 'units', 'price', 'value', 'cost', 'as_of'])]
class Position extends Model
{
    /** @use HasFactory<PositionFactory> */
    use HasFactory, HasUuids;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'units' => 'decimal:6',
            'price' => 'decimal:6',
            'value' => 'integer',
            'cost' => 'integer',
            'as_of' => 'date:Y-m-d',
        ];
    }

    /** @return BelongsTo<Account, $this> */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }
}
