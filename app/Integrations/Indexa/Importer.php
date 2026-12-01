<?php

namespace App\Integrations\Indexa;

use App\Models\Account;
use Illuminate\Support\Facades\DB;

/**
 * Stores Indexa Capital exports on an account. Each import replaces what the
 * account held before, so re-importing a newer export is always safe.
 */
class Importer
{
    /**
     * @param  list<array{name: string, isin: string, units: string, price: string, value: int}>  $positions
     */
    public static function positions(Account $account, array $positions, string $asOf): void
    {
        DB::transaction(function () use ($account, $positions, $asOf) {
            // The export has no cost per holding, so keep what was entered for each ISIN.
            $costs = $account->positions()->pluck('cost', 'isin');

            $account->positions()->delete();
            $account->positions()->createMany(
                array_map(fn (array $position) => [...$position, 'cost' => $costs->get($position['isin']), 'as_of' => $asOf], $positions),
            );
        });
    }

    /**
     * @param  list<array{date: string, value: int, contributed: int, gain: int, index: string, contribution: int}>  $valuations
     */
    public static function valuations(Account $account, array $valuations): void
    {
        DB::transaction(function () use ($account, $valuations) {
            $account->valuations()->delete();

            foreach (array_chunk($valuations, 500) as $chunk) {
                $account->valuations()->createMany(
                    array_map(fn (array $row) => collect($row)->except('contribution')->all(), $chunk),
                );
            }
        });
    }
}
