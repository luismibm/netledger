<?php

namespace App\Enums;

/**
 * What a recurrence is. Same shape, different behaviour: the kind decides the sign of the
 * money and whether it is the base the month is measured against.
 */
enum RecurrenceKind: string
{
    case Income = 'income';
    case Subscription = 'subscription';
    case Bill = 'bill';
    /** Between two of the user's own accounts: moves balances, never totals. */
    case Transfer = 'transfer';

    /** +1 when money comes in, -1 when it goes out. */
    public function sign(): int
    {
        return $this === self::Income ? 1 : -1;
    }

    /** Signed minor units for a positive amount. */
    public function signed(int $amount): int
    {
        return $this->sign() * abs($amount);
    }

    public function isIncome(): bool
    {
        return $this === self::Income;
    }

    public function isTransfer(): bool
    {
        return $this === self::Transfer;
    }
}
