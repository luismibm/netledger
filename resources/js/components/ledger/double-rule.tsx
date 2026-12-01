import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * A figure with the accountant's double rule under it: the mark of a total
 * that balances. It is netledger's signature, so keep it for real totals.
 */
export function DoubleRule({
    children,
    className,
    weight = 'thin',
}: {
    children: ReactNode;
    className?: string;
    weight?: 'thin' | 'bold';
}) {
    const rule = cn(
        'h-0 border-t border-current',
        weight === 'bold' ? 'border-t-[1.5px]' : 'border-t',
    );

    return (
        <span className={cn('inline-flex flex-col gap-[2px]', className)}>
            <span className="pb-0.5">{children}</span>
            <span aria-hidden className={rule} />
            <span aria-hidden className={rule} />
        </span>
    );
}
