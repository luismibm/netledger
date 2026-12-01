import { cell as td, headCell as th } from '@/components/ledger/table';
import { formatAmount, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CategorySpending, MonthSummary } from '@/types';

/**
 * Where the month's money went, by the user's own categories: each one as a
 * share of the expected income and of everything spent, like the
 * spreadsheet's "% Nómina" and "% Total" columns side by side.
 */
export function CategoryBreakdown({
    spending,
    summary,
}: {
    spending: CategorySpending[];
    summary: MonthSummary;
}) {
    const rows = spending.filter((s) => s.currency === summary.currency);

    if (rows.length === 0) {
        return null;
    }

    return (
        <section className="overflow-hidden rounded-md bg-card">
            <header className="flex h-[38px] items-center justify-between px-2.5">
                <h2 className="text-[13px] font-semibold">
                    Spending by category
                </h2>
                <span className="font-mono text-[11px] text-muted-foreground">
                    {formatAmount(summary.spent)}
                </span>
            </header>
            <table className="w-full table-fixed border-collapse text-[13px]">
                <thead className="bg-muted/60">
                    <tr>
                        <th className={th}>Category</th>
                        <th className={cn(th, 'w-[84px] text-right')}>Spent</th>
                        <th className={cn(th, 'w-[64px] text-right')}>
                            % Inc.
                        </th>
                        <th className={cn(th, 'w-[76px] text-right')}>
                            % Total
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => {
                        const ofTotal =
                            summary.spent > 0 ? row.spent / summary.spent : 0;

                        return (
                            <tr
                                key={row.category_id ?? 'none'}
                                className="border-t border-grid"
                            >
                                <td
                                    className={cn(
                                        td,
                                        'truncate',
                                        !row.name &&
                                            'text-muted-foreground italic',
                                    )}
                                >
                                    <span
                                        aria-hidden
                                        className="mr-2 inline-block size-2 rounded-[1px] align-middle"
                                        style={{
                                            backgroundColor:
                                                row.color ??
                                                'var(--color-muted-foreground)',
                                        }}
                                    />
                                    {row.name ?? 'Uncategorised'}
                                </td>
                                <td
                                    className={cn(
                                        td,
                                        'text-right font-mono text-xs tabular-nums',
                                    )}
                                >
                                    {formatAmount(row.spent)}
                                </td>
                                <td
                                    className={cn(
                                        td,
                                        'text-right font-mono text-xs text-muted-foreground tabular-nums',
                                    )}
                                >
                                    {summary.income_expected > 0
                                        ? formatPercent(
                                              row.spent /
                                                  summary.income_expected,
                                          )
                                        : '—'}
                                </td>
                                <td
                                    className={cn(
                                        td,
                                        'relative text-right font-mono text-xs tabular-nums',
                                    )}
                                >
                                    <span
                                        aria-hidden
                                        className="absolute inset-y-1.5 right-1 rounded-[1px] bg-foreground/15"
                                        style={{
                                            width: `max(0px, calc(${ofTotal * 100}% - 8px))`,
                                        }}
                                    />
                                    <span className="relative font-medium">
                                        {formatPercent(ofTotal)}
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </section>
    );
}
