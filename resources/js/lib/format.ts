/**
 * Format an amount stored in minor units (cents) for display.
 */
export function formatMoney(cents: number, currency: string): string {
    return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
    }).format(cents / 100);
}

/**
 * Format an amount in minor units as a bare figure, the way a ledger column
 * shows it: no currency symbol, always two decimals, optionally signed.
 */
export function formatAmount(
    cents: number,
    { signed = false }: { signed?: boolean } = {},
): string {
    return new Intl.NumberFormat(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        signDisplay: signed ? 'exceptZero' : 'auto',
    }).format(cents / 100);
}

/**
 * Format a decimal string (units, unit prices) keeping up to five decimals.
 */
export function formatDecimal(value: string): string {
    return new Intl.NumberFormat(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 5,
    }).format(Number(value));
}

/**
 * Format a ratio (0.535) as a percentage with one decimal.
 */
export function formatPercent(ratio: number): string {
    return new Intl.NumberFormat(undefined, {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    }).format(ratio);
}

/**
 * A compact `01 Dec` for dense tables, without shifting through a timezone.
 */
export function formatShortDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
    });
}

/**
 * The short name of a `YYYY-MM` month, e.g. `Nov`.
 */
export function formatMonth(month: string): string {
    return new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, {
        month: 'short',
    });
}

/**
 * Format a `YYYY-MM-DD` date without shifting it through a timezone.
 */
export function formatDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

/**
 * Today as `YYYY-MM-DD` in the user's local timezone.
 */
export function today(): string {
    return new Date().toLocaleDateString('en-CA');
}
