<?php

namespace App\Enums;

use Carbon\CarbonImmutable;

/**
 * How often a recurrence comes due.
 */
enum Cadence: string
{
    case Weekly = 'weekly';
    case Monthly = 'monthly';
    case Quarterly = 'quarterly';
    case Yearly = 'yearly';

    /**
     * The n-th due date counted from the start. Always computed from the start, never by
     * stepping from the previous date, so a recurrence on the 31st stays on the last day of
     * short months without drifting to the 28th for good.
     */
    public function nth(CarbonImmutable $start, int $n): CarbonImmutable
    {
        return match ($this) {
            self::Weekly => $start->addWeeks($n),
            self::Monthly => $start->addMonthsNoOverflow($n),
            self::Quarterly => $start->addMonthsNoOverflow(3 * $n),
            self::Yearly => $start->addYearsNoOverflow($n),
        };
    }

    /** How many times it comes due in an average month, to compare costs. */
    public function perMonth(): float
    {
        return match ($this) {
            self::Weekly => 52 / 12,
            self::Monthly => 1.0,
            self::Quarterly => 1 / 3,
            self::Yearly => 1 / 12,
        };
    }
}
