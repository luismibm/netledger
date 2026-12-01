import { Link } from '@inertiajs/react';
import { Amount } from '@/components/ledger/amount';
import { DoubleRule } from '@/components/ledger/double-rule';
import { formatAmount, formatShortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { index as transactionsIndex } from '@/routes/transactions';
import type { LedgerEntry } from '@/types';
import { cell as td, headCell as th } from '@/components/ledger/table';

/**
 * The latest movements as a spreadsheet: row numbers, aligned figures, an
 * in-cell bar for how big each one is and the running balance after it.
 */
export function LedgerTable({
    entries,
    totalCount,
}: {
    entries: LedgerEntry[];
    totalCount: number;
}) {
    // Bars share one linear scale, so the few movements that matter stand out.
    const largest = Math.max(...entries.map((e) => Math.abs(e.amount)), 1);
    const currencies = new Set(entries.map((e) => e.account.currency));
    const sum = entries.reduce((total, e) => total + e.amount, 0);

    return (
        <section className="min-w-0 overflow-hidden rounded-md bg-card">
            <header className="flex h-[38px] items-center justify-between gap-3 px-2.5">
                <div className="flex items-baseline gap-2">
                    <h2 className="text-[13px] font-semibold">
                        Latest transactions
                    </h2>
                    <span className="font-mono text-[11px] text-muted-foreground">
                        {entries.length} of {totalCount}
                    </span>
                </div>
                <Link
                    href={transactionsIndex()}
                    className="rounded-sm bg-muted px-2 py-0.5 text-xs font-medium hover:bg-secondary"
                >
                    View all
                </Link>
            </header>

            {entries.length === 0 ? (
                <p className="px-2.5 py-6 text-[13px] text-muted-foreground">
                    No transactions yet.
                </p>
            ) : (
                <table className="w-full table-fixed border-collapse text-[13px]">
                    <thead className="bg-muted/60">
                        <tr>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-9 px-0 text-center sm:table-cell',
                                )}
                            >
                                #
                            </th>
                            <th className={cn(th, 'w-[76px] text-foreground')}>
                                Date ↓
                            </th>
                            <th className={th}>Description</th>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-[132px] md:table-cell',
                                )}
                            >
                                Account
                            </th>
                            <th className={cn(th, 'w-[104px] text-right')}>
                                Amount
                            </th>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-[104px] lg:table-cell',
                                )}
                            >
                                Size
                            </th>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-[112px] text-right sm:table-cell',
                                )}
                            >
                                Balance
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.map((entry, index) => (
                            <tr
                                key={entry.id}
                                className="border-b border-grid last:border-b-0 hover:bg-patina/40"
                            >
                                <td className="hidden h-8 bg-muted/60 text-center font-mono text-[11px] text-muted-foreground sm:table-cell">
                                    {index + 1}
                                </td>
                                <td
                                    className={cn(
                                        td,
                                        'font-mono text-xs text-muted-foreground',
                                    )}
                                >
                                    {formatShortDate(entry.date)}
                                </td>
                                <td className={cn(td, 'truncate')}>
                                    {entry.description}
                                </td>
                                <td
                                    className={cn(
                                        td,
                                        'hidden truncate text-xs text-muted-foreground md:table-cell',
                                    )}
                                >
                                    {entry.account.name}
                                </td>
                                <td
                                    className={cn(td, 'text-right font-medium')}
                                >
                                    <Amount
                                        cents={entry.amount}
                                        kind={
                                            entry.transfer_id
                                                ? 'transfer'
                                                : 'movement'
                                        }
                                    />
                                </td>
                                <td className={cn(td, 'hidden lg:table-cell')}>
                                    <div
                                        className={cn(
                                            'h-2.5 min-w-0.5 rounded-[1px]',
                                            entry.amount > 0
                                                ? 'bg-positive'
                                                : 'bg-muted-foreground',
                                        )}
                                        style={{
                                            width: `${(Math.abs(entry.amount) / largest) * 100}%`,
                                        }}
                                    />
                                </td>
                                <td
                                    className={cn(
                                        td,
                                        'hidden bg-muted/30 text-right text-xs text-muted-foreground sm:table-cell',
                                    )}
                                >
                                    <Amount
                                        cents={entry.balance_after}
                                        kind="balance"
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    {currencies.size === 1 && entries.length > 1 && (
                        <tfoot className="border-t border-grid">
                            <tr>
                                <td className="hidden sm:table-cell" />
                                <td
                                    colSpan={2}
                                    className={cn(td, 'h-10 font-semibold')}
                                >
                                    Σ {entries.length} transactions
                                </td>
                                <td className="hidden md:table-cell" />
                                <td className={cn(td, 'h-10 text-right')}>
                                    <DoubleRule className="font-mono font-medium tabular-nums">
                                        {formatAmount(sum, { signed: true })}
                                    </DoubleRule>
                                </td>
                                <td className="hidden lg:table-cell" />
                                <td className="hidden sm:table-cell" />
                            </tr>
                        </tfoot>
                    )}
                </table>
            )}
        </section>
    );
}
