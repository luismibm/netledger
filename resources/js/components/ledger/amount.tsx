import { formatAmount } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * A signed ledger figure: verdigris when money comes in, ink when it goes out.
 * Red (cuprite) is reserved for balances below zero, never for an ordinary expense.
 */
export function Amount({
    cents,
    kind = 'movement',
    className,
}: {
    cents: number;
    /** `movement` signs and colours flows; `balance` only flags overdrafts; `transfer` signs without colour. */
    kind?: 'movement' | 'balance' | 'transfer';
    className?: string;
}) {
    const tone =
        kind === 'movement'
            ? cents > 0 && 'text-positive'
            : kind === 'balance' && cents < 0 && 'text-negative';

    return (
        <span className={cn('font-mono tabular-nums', tone, className)}>
            {formatAmount(cents, { signed: kind !== 'balance' })}
        </span>
    );
}
