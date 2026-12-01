import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * A row of spreadsheet-like cells. The 1px gaps show the grid colour
 * through, so cells read as separated without an outer border.
 */
export function StatStrip({
    className,
    children,
    ...props
}: React.ComponentProps<'section'>) {
    return (
        <section
            className={cn(
                'grid grid-cols-2 gap-px overflow-hidden rounded-md bg-grid',
                className,
            )}
            {...props}
        >
            {children}
        </section>
    );
}

export function StatCell({
    label,
    className,
    children,
}: {
    label: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div
            className={cn(
                'flex min-h-[92px] flex-col justify-between gap-2 bg-card px-3 py-2.5',
                className,
            )}
        >
            <span className="truncate font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
                {label}
            </span>
            {children}
        </div>
    );
}

export function StatFigure({
    className,
    children,
}: {
    className?: string;
    children: ReactNode;
}) {
    return (
        <span
            className={cn(
                'font-mono text-xl leading-6 font-medium tabular-nums',
                className,
            )}
        >
            {children}
        </span>
    );
}

export function StatNote({ children }: { children: ReactNode }) {
    return (
        <span className="h-4 truncate text-xs leading-4 text-muted-foreground">
            {children}
        </span>
    );
}
