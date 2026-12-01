import { useId, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import {
    formatAmount,
    formatDate,
    formatMonth,
    formatPercent,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Valuation } from '@/types';

const PERIODS = ['1M', '3M', 'YTD', '1Y', 'All'] as const;
type Period = (typeof PERIODS)[number];

const W = 1000;
const H = 200;

/**
 * How much the portfolio gained or lost over time: market value against what
 * went in, the gap between them shaded by sign, and the gain of each month.
 */
export function Performance({ history }: { history: Valuation[] }) {
    const [period, setPeriod] = useState<Period>('1Y');
    const [hover, setHover] = useState<number | null>(null);
    const clipId = useId();

    const visible = useMemo(() => slice(history, period), [history, period]);

    if (history.length < 2) {
        return null;
    }

    // The visible starts the day before its first row, so a period's gain counts its first day too.
    const startIndex = Math.max(history.indexOf(visible[0]) - 1, 0);
    const start = history[startIndex];
    const end = visible[visible.length - 1];
    const gained = end.gain - start.gain;
    const performance = Number(end.index) / Number(start.index) - 1;
    const contributed = end.contributed - start.contributed;

    const values = visible.flatMap((v) => [v.value, v.contributed]);
    const min = Math.min(...values) * 0.98;
    const max = Math.max(...values) * 1.02;
    const x = (i: number) =>
        visible.length === 1 ? 0 : (i / (visible.length - 1)) * W;
    const y = (cents: number) => H - ((cents - min) / (max - min || 1)) * H;

    const valueLine = visible.map((v, i) => `${x(i)},${y(v.value)}`).join(' ');
    const contributedLine = visible
        .map((v, i) =>
            i === 0
                ? `${x(i)},${y(v.contributed)}`
                : `${x(i)},${y(visible[i - 1].contributed)} ${x(i)},${y(v.contributed)}`,
        )
        .join(' ');
    const gap = `${valueLine} ${contributedLine.split(' ').reverse().join(' ')}`;
    const above = `0,0 ${W},0 ${contributedLine.split(' ').reverse().join(' ')}`;
    const below = `0,${H} ${W},${H} ${contributedLine.split(' ').reverse().join(' ')}`;

    const hovered = hover === null ? end : visible[hover];

    const onMove = (event: MouseEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        const ratio = (event.clientX - box.left) / box.width;
        setHover(
            Math.round(Math.min(Math.max(ratio, 0), 1) * (visible.length - 1)),
        );
    };

    return (
        <div className="rounded-md bg-card">
            <header className="flex h-[38px] items-center justify-between px-2.5">
                <h3 className="text-[13px] font-semibold">Gain over time</h3>
                <div className="flex gap-0.5 rounded-sm bg-muted p-0.5">
                    {PERIODS.map((p) => (
                        <button
                            key={p}
                            type="button"
                            onClick={() => setPeriod(p)}
                            className={cn(
                                'rounded-[3px] px-2 py-0.5 font-mono text-[11px]',
                                p === period
                                    ? 'bg-card font-medium text-foreground shadow-xs'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </header>

            <dl className="grid grid-cols-3 gap-px bg-grid">
                <PeriodFigure label={`Gained · ${period}`}>
                    <span
                        className={cn(
                            gained > 0 && 'text-positive',
                            gained < 0 && 'text-negative',
                        )}
                    >
                        {formatAmount(gained, { signed: true })}
                    </span>
                </PeriodFigure>
                <PeriodFigure label={`Return · ${period}`}>
                    <span
                        className={cn(
                            performance > 0 && 'text-positive',
                            performance < 0 && 'text-negative',
                        )}
                    >
                        {performance > 0 ? '+' : ''}
                        {formatPercent(performance)}
                    </span>
                </PeriodFigure>
                <PeriodFigure label={`Contributed · ${period}`}>
                    {formatAmount(contributed, { signed: true })}
                </PeriodFigure>
            </dl>

            <div className="px-2.5 pt-3">
                <div className="flex items-baseline justify-between font-mono text-[11px] text-muted-foreground">
                    <span>{formatDate(hovered.date)}</span>
                    <span className="flex gap-3">
                        <span>
                            Value{' '}
                            <span className="text-foreground">
                                {formatAmount(hovered.value)}
                            </span>
                        </span>
                        <span>
                            In{' '}
                            <span className="text-foreground">
                                {formatAmount(hovered.contributed)}
                            </span>
                        </span>
                        <span>
                            Gain{' '}
                            <span
                                className={cn(
                                    hovered.gain >= 0
                                        ? 'text-positive'
                                        : 'text-negative',
                                )}
                            >
                                {formatAmount(hovered.gain, { signed: true })}
                            </span>
                        </span>
                    </span>
                </div>

                <div
                    className="relative mt-1.5 h-[200px] cursor-crosshair"
                    onMouseMove={onMove}
                    onMouseLeave={() => setHover(null)}
                >
                    <svg
                        viewBox={`0 0 ${W} ${H}`}
                        preserveAspectRatio="none"
                        className="absolute inset-0 size-full overflow-visible"
                        aria-label="Market value against contributions"
                        role="img"
                    >
                        <defs>
                            <clipPath id={`${clipId}-above`}>
                                <polygon points={above} />
                            </clipPath>
                            <clipPath id={`${clipId}-below`}>
                                <polygon points={below} />
                            </clipPath>
                        </defs>
                        <polygon
                            points={gap}
                            clipPath={`url(#${clipId}-above)`}
                            className="fill-positive/20"
                        />
                        <polygon
                            points={gap}
                            clipPath={`url(#${clipId}-below)`}
                            className="fill-negative/20"
                        />
                        <polyline
                            points={contributedLine}
                            fill="none"
                            className="stroke-muted-foreground"
                            strokeWidth={1.25}
                            strokeDasharray="4 3"
                            vectorEffect="non-scaling-stroke"
                        />
                        <polyline
                            points={valueLine}
                            fill="none"
                            className="stroke-foreground"
                            strokeWidth={1.5}
                            vectorEffect="non-scaling-stroke"
                        />
                        {hover !== null && (
                            <line
                                x1={x(hover)}
                                x2={x(hover)}
                                y1={0}
                                y2={H}
                                className="stroke-muted-foreground/60"
                                strokeWidth={1}
                                vectorEffect="non-scaling-stroke"
                            />
                        )}
                    </svg>
                    <span className="absolute top-0 left-0 font-mono text-[10px] text-muted-foreground">
                        {formatAmount(max)}
                    </span>
                    <span className="absolute bottom-0 left-0 font-mono text-[10px] text-muted-foreground">
                        {formatAmount(min)}
                    </span>
                </div>
                <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-foreground">
                    <span>{formatDate(visible[0].date)}</span>
                    <span className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                            <span className="h-px w-3 bg-foreground" /> Value
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-3 border-t border-dashed border-muted-foreground" />{' '}
                            Contributed
                        </span>
                    </span>
                    <span>{formatDate(end.date)}</span>
                </div>
            </div>

            <MonthlyGains history={history} from={visible[0].date} />
        </div>
    );
}

function PeriodFigure({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="bg-card px-2.5 py-2">
            <dt className="font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
                {label}
            </dt>
            <dd className="mt-1 font-mono text-base font-medium tabular-nums">
                {children}
            </dd>
        </div>
    );
}

/**
 * The gain each month added or took away, contributions aside: green up, red down.
 */
function MonthlyGains({
    history,
    from,
}: {
    history: Valuation[];
    from: string;
}) {
    const months = monthlyGains(history).filter(
        (m) => m.month >= from.slice(0, 7),
    );
    const largest = Math.max(...months.map((m) => Math.abs(m.gain)), 1);

    if (months.length === 0) {
        return null;
    }

    return (
        <div className="px-2.5 pt-4 pb-3">
            <div className="mb-1 font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
                Gain by month
            </div>
            <div className="flex h-20 gap-1">
                {months.map((m) => (
                    <div
                        key={m.month}
                        title={`${formatMonth(m.month)} ${m.month.slice(0, 4)}: ${formatAmount(m.gain, { signed: true })}`}
                        className="flex flex-1 flex-col"
                    >
                        <div className="flex flex-1 items-end border-b border-muted-foreground/40">
                            {m.gain > 0 && (
                                <div
                                    className="w-full rounded-t-[1px] bg-positive"
                                    style={{
                                        height: `${(m.gain / largest) * 100}%`,
                                    }}
                                />
                            )}
                        </div>
                        <div className="flex flex-1 items-start">
                            {m.gain < 0 && (
                                <div
                                    className="w-full rounded-b-[1px] bg-negative"
                                    style={{
                                        height: `${(-m.gain / largest) * 100}%`,
                                    }}
                                />
                            )}
                        </div>
                    </div>
                ))}
            </div>
            <div className="mt-1 flex gap-1">
                {months.map((m) => (
                    <span
                        key={m.month}
                        className="flex-1 text-center font-mono text-[10px] text-muted-foreground uppercase"
                    >
                        {formatMonth(m.month).slice(0, 1)}
                    </span>
                ))}
            </div>
        </div>
    );
}

/** Each month's gain: the reported gain at its last day minus the previous month's. */
function monthlyGains(history: Valuation[]): { month: string; gain: number }[] {
    const lastOfMonth = new Map<string, Valuation>();

    for (const valuation of history) {
        lastOfMonth.set(valuation.date.slice(0, 7), valuation);
    }

    let previous = 0;

    return [...lastOfMonth.entries()].map(([month, valuation]) => {
        const gain = valuation.gain - previous;
        previous = valuation.gain;

        return { month, gain };
    });
}

function slice(history: Valuation[], period: Period): Valuation[] {
    if (period === 'All' || history.length === 0) {
        return history;
    }

    const last = new Date(`${history[history.length - 1].date}T00:00:00`);
    const from = new Date(last);

    if (period === '1M') from.setMonth(from.getMonth() - 1);
    if (period === '3M') from.setMonth(from.getMonth() - 3);
    if (period === '1Y') from.setFullYear(from.getFullYear() - 1);
    if (period === 'YTD') from.setMonth(0, 1);

    const iso = from.toLocaleDateString('en-CA');
    const rows = history.filter(
        (v) => v.date > iso || (period === 'YTD' && v.date >= iso),
    );

    return rows.length >= 2 ? rows : history.slice(-2);
}
