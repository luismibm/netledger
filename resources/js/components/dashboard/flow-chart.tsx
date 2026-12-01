import { formatAmount, formatMonth } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DashboardSummary } from '@/types';

/**
 * Income against expenses for the last twelve months. Past months fade back
 * so the current one reads first.
 */
export function FlowChart({
    summary,
    showCurrency,
}: {
    summary: DashboardSummary;
    showCurrency: boolean;
}) {
    const largest = Math.max(
        ...summary.months.flatMap((m) => [m.income, m.expenses]),
        1,
    );
    const last = summary.months.length - 1;

    return (
        <section className="rounded-md bg-card">
            <header className="flex h-[38px] items-center justify-between px-2.5">
                <h2 className="text-[13px] font-semibold">
                    Cash flow · 12 months
                    {showCurrency && (
                        <span className="ml-1.5 font-mono text-[11px] font-normal text-muted-foreground">
                            {summary.currency}
                        </span>
                    )}
                </h2>
                <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <span className="size-2 rounded-[1px] bg-positive" />
                        In
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="size-2 rounded-[1px] bg-muted-foreground" />
                        Out
                    </span>
                </div>
            </header>

            <div className="px-2.5 pt-1 pb-2">
                <div className="flex h-24 items-end gap-1 border-b border-muted-foreground/30">
                    {summary.months.map((month, index) => (
                        <div
                            key={month.month}
                            title={`${formatMonth(month.month)}: +${formatAmount(month.income)} / −${formatAmount(month.expenses)}`}
                            className={cn(
                                'flex h-full flex-1 items-end justify-center gap-[2px]',
                                index !== last && 'opacity-45',
                            )}
                        >
                            <div
                                className="w-full max-w-2.5 rounded-t-[1px] bg-positive"
                                style={{
                                    height: `${(month.income / largest) * 100}%`,
                                }}
                            />
                            <div
                                className="w-full max-w-2.5 rounded-t-[1px] bg-muted-foreground"
                                style={{
                                    height: `${(month.expenses / largest) * 100}%`,
                                }}
                            />
                        </div>
                    ))}
                </div>
                <div className="mt-1 flex gap-1">
                    {summary.months.map((month, index) => (
                        <span
                            key={month.month}
                            className={cn(
                                'flex-1 text-center font-mono text-[10px] text-muted-foreground uppercase',
                                index === last && 'font-medium text-foreground',
                            )}
                        >
                            {formatMonth(month.month).slice(0, 1)}
                        </span>
                    ))}
                </div>
            </div>
        </section>
    );
}
