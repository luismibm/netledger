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
