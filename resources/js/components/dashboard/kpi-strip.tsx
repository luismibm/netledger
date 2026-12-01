import { DoubleRule } from '@/components/ledger/double-rule';
import {
    StatCell,
    StatFigure,
    StatNote,
    StatStrip,
} from '@/components/ledger/stat';
import { formatAmount, formatMoney, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DashboardSummary } from '@/types';

/** The 50/30/20 rule's savings share, drawn as a reference on the savings bar. */
const SAVINGS_REFERENCE = 0.2;

/**
 * This month at a glance, laid out as one row of spreadsheet cells.
 */
export function KpiStrip({
    summary,
    accountsCount,
    showCurrency,
}: {
    summary: DashboardSummary;
    accountsCount: number;
    showCurrency: boolean;
}) {
    const net = summary.income - summary.expenses;
    const openingBalance = summary.balance - net;
    const monthChange =
        openingBalance > 0 && net !== 0 ? net / openingBalance : null;
    const savingsRate = summary.income > 0 ? net / summary.income : null;
    const month = new Date().toLocaleDateString(undefined, { month: 'short' });

    return (
        <StatStrip
            aria-label={`${summary.currency} summary`}
            className="xl:grid-cols-[1.5fr_repeat(4,minmax(0,1fr))]"
        >
            <StatCell
                className="col-span-2 xl:col-span-1"
                label={`Total balance${showCurrency ? ` · ${summary.currency}` : ''} · ${accountsCount} ${accountsCount === 1 ? 'account' : 'accounts'}`}
            >
                <div className="flex items-end justify-between gap-3">
                    <DoubleRule
                        weight="bold"
                        className={cn(
                            'font-display text-[28px] leading-[30px] font-extrabold tracking-[-0.03em]',
                            summary.balance < 0 && 'text-negative',
                        )}
                    >
                        {formatMoney(summary.balance, summary.currency)}
                    </DoubleRule>
                    {monthChange !== null && (
                        <span
                            className={cn(
                                'mb-1 font-mono text-xs whitespace-nowrap',
                                monthChange >= 0
                                    ? 'text-positive'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {monthChange >= 0 ? '▲' : '▼'}{' '}
                            {formatPercent(Math.abs(monthChange))} this month
                        </span>
                    )}
                </div>
            </StatCell>

            <StatCell label={`Income ${month}`}>
                <StatFigure className="text-positive">
                    {formatAmount(summary.income, { signed: true })}
                </StatFigure>
                <StatNote>
                    {plural(summary.income_count, 'transaction')}
                </StatNote>
            </StatCell>

            <StatCell label={`Expenses ${month}`}>
                <StatFigure>
                    {formatAmount(-summary.expenses, { signed: true })}
                </StatFigure>
                <StatNote>
                    {plural(summary.expenses_count, 'transaction')}
                </StatNote>
            </StatCell>

            <StatCell label={`Net ${month}`}>
                <StatFigure className={cn(net < 0 && 'text-negative')}>
                    {formatAmount(net, { signed: true })}
                </StatFigure>
                <SplitBar income={summary.income} expenses={summary.expenses} />
            </StatCell>

            <StatCell label="Savings rate">
                <StatFigure
                    className={cn(
                        savingsRate !== null &&
                            savingsRate < 0 &&
                            'text-negative',
                    )}
                >
                    {savingsRate === null ? '—' : formatPercent(savingsRate)}
                </StatFigure>
                <SavingsBar rate={savingsRate} />
            </StatCell>
        </StatStrip>
    );
}

/** Where this month's money went: verdigris kept, slate spent. */
function SplitBar({ income, expenses }: { income: number; expenses: number }) {
    const total = income + expenses;

    if (total === 0) {
        return <StatNote>No movements yet</StatNote>;
    }

    const incomeShare = Math.round((income / total) * 100);

    return (
        <div
            className="flex h-4 items-center gap-2"
            title={`${incomeShare}% income, ${100 - incomeShare}% expenses`}
        >
            <div className="flex h-1.5 flex-1 gap-0.5">
                <div
                    className="rounded-[1px] bg-positive"
                    style={{ flexGrow: income }}
                />
                <div
                    className="rounded-[1px] bg-muted-foreground"
                    style={{ flexGrow: expenses }}
                />
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
                {incomeShare} / {100 - incomeShare}
            </span>
        </div>
    );
}

function SavingsBar({ rate }: { rate: number | null }) {
    if (rate === null) {
        return <StatNote>No income this month</StatNote>;
    }

    const filled = Math.min(Math.max(rate, 0), 1) * 100;

    return (
        <div
            className="flex h-4 items-center gap-2"
            title={`Reference: save ${SAVINGS_REFERENCE * 100}% of income`}
        >
            <div className="relative h-1.5 flex-1 rounded-[1px] bg-grid">
                <div
                    className={cn(
                        'h-full rounded-[1px]',
                        rate >= SAVINGS_REFERENCE ? 'bg-positive' : 'bg-copper',
                    )}
                    style={{ width: `${filled}%` }}
                />
                <div
                    aria-hidden
                    className="absolute -top-[3px] h-3 w-[1.5px] bg-foreground"
                    style={{ left: `${SAVINGS_REFERENCE * 100}%` }}
                />
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
                ref. {SAVINGS_REFERENCE * 100} %
            </span>
        </div>
    );
}

function plural(count: number, noun: string): string {
    return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
