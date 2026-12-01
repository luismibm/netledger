<?php

namespace App\Ledger;

use App\Models\Account;
use App\Models\Recurrence;
use App\Models\Transaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Money moved between two of the user's accounts, recorded as two legs that share a
 * transfer_id: out of one account, into the other. Balances move; totals do not.
 */
final class Transfer
{
    /**
     * @return array{0: Transaction, 1: Transaction} The outgoing and the incoming leg.
     */
    public static function record(
        Account $from,
        Account $to,
        int $cents,
        string $date,
        string $description,
        ?Recurrence $recurrence = null,
        ?string $dueOn = null,
    ): array {
        return DB::transaction(function () use ($from, $to, $cents, $date, $description, $recurrence, $dueOn) {
            $id = (string) Str::uuid7();
            $leg = fn (Account $account, int $amount, bool $planned) => Transaction::create([
                'user_id' => $account->user_id,
                'account_id' => $account->id,
                'transfer_id' => $id,
                // Only the outgoing leg fulfils the plan, so a due date is paid once.
                'recurrence_id' => $planned ? $recurrence?->id : null,
                'due_on' => $planned ? $dueOn : null,
                'amount' => $amount,
                'date' => $date,
                'description' => $description,
            ]);

            return [$leg($from, -abs($cents), true), $leg($to, abs($cents), false)];
        });
    }
}
