<?php

namespace App\Support;

/**
 * Money is stored as integer minor units (cents) everywhere. This is the one place where
 * an amount typed in euros ("1371.75") becomes cents.
 */
final class Money
{
    public static function cents(int|float|string $amount): int
    {
        return (int) round((float) $amount * 100);
    }
}
