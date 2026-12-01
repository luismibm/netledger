import { DoubleRule } from '@/components/ledger/double-rule';
import {
    StatCell,
    StatFigure,
    StatNote,
    StatStrip,
} from '@/components/ledger/stat';
import { formatAmount, formatMoney, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { MonthSummary } from '@/types';

/**
 * The month against its plan: where it is heading, how much of the expected
 * income has arrived, how much of what is committed is paid, and what the
 * spending is as a share of income (the "% Nómina" of the spreadsheet).
 */
export function MonthStrip({
    summary,
    label,
    showCurrency,
}: {
    summary: MonthSummary;
    label: string;
    showCurrency: boolean;
}) {
    const share =
        summary.income_expected > 0
            ? summary.spent / summary.income_expected
            : null;

    return (
        <StatStrip
            aria-label={`${summary.currency} month`}
            className="xl:grid-cols-[1.5fr_repeat(3,minmax(0,1fr))]"
        >
            <StatCell
                className="col-span-2 xl:col-span-1"
                label={`Projected end of ${label}${showCurrency ? ` · ${summary.currency}` : ''}`}
            >
                <div className="flex items-end justify-between gap-3">
                    <DoubleRule
                        weight="bold"
                        className={cn(
                            'font-display text-[28px] leading-[30px] font-extrabold tracking-[-0.03em]',
                            summary.projected < 0 && 'text-negative',
                        )}
                    >
                        {summary.projected > 0 ? '+' : ''}
                        {formatMoney(summary.projected, summary.currency)}
                    </DoubleRule>
                    <span className="mb-1 text-xs text-muted-foreground">
                        if every plan comes true
                    </span>
                </div>
            </StatCell>

            <StatCell label="Income received">
                <StatFigure className="text-positive">
                    {formatAmount(summary.income_received, { signed: true })}
                </StatFigure>
                <Progress
                    done={summary.income_received}
                    total={summary.income_expected}
                    note={`of ${formatAmount(summary.income_expected)} expected`}
                    className="bg-positive"
                />
            </StatCell>

            <StatCell label="Commitments paid">
                <StatFigure>
                    {formatAmount(summary.commitments_paid)}
                </StatFigure>
                <Progress
                    done={summary.commitments_paid}
                    total={summary.commitments}
                    note={`of ${formatAmount(summary.commitments)} planned`}
                    className="bg-muted-foreground"
                />
            </StatCell>

            <StatCell label="Spent">
                <StatFigure
                    className={cn(
                        share !== null && share > 1 && 'text-negative',
                    )}
                >
                    {formatAmount(-summary.spent, { signed: true })}
                </StatFigure>
                <StatNote>
                    {share === null
                        ? 'No income expected'
                        : `${formatPercent(share)} of expected income`}
                </StatNote>
            </StatCell>
        </StatStrip>
    );
}

function Progress({
    done,
    total,
    note,
    className,
}: {
    done: number;
    total: number;
    note: string;
    className: string;
}) {
    if (total <= 0) {
        return <StatNote>Nothing planned</StatNote>;
    }

    return (
        <div className="flex h-4 items-center gap-2" title={note}>
            <div className="h-1.5 flex-1 rounded-[1px] bg-grid">
                <div
                    className={cn('h-full rounded-[1px]', className)}
                    style={{ width: `${Math.min(done / total, 1) * 100}%` }}
                />
            </div>
            <span className="shrink-0 truncate text-[11px] text-muted-foreground">
                {note}
            </span>
        </div>
    );
}
