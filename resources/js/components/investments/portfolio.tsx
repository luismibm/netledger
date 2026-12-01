import { Performance } from '@/components/investments/performance';
import { Form } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import PositionController from '@/actions/App/Http/Controllers/PositionController';
import InputError from '@/components/input-error';
import { DoubleRule } from '@/components/ledger/double-rule';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    StatCell,
    StatFigure,
    StatNote,
    StatStrip,
} from '@/components/ledger/stat';
import { ALLOCATION_COLORS } from '@/lib/allocation';
import {
    formatAmount,
    formatDate,
    formatDecimal,
    formatMoney,
    formatPercent,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Investment, Position } from '@/types';
import { cell as td, headCell as th } from '@/components/ledger/table';

/**
 * One investment account: what it is worth against what went in, and every
 * position with its weight.
 */
export function Portfolio({ investment }: { investment: Investment }) {
    const { value, contributed, currency } = investment;
    const known = contributed > 0;
    const gain = value - contributed;
    const totalCost = investment.positions.every((p) => p.cost !== null)
        ? investment.positions.reduce((sum, p) => sum + (p.cost ?? 0), 0)
        : null;
    const latest = investment.history[investment.history.length - 1];
    const performance = latest ? Number(latest.index) / 100 - 1 : null;
    const colorOf = (index: number) =>
        ALLOCATION_COLORS[index % ALLOCATION_COLORS.length];

    return (
        <section aria-label={investment.name} className="flex flex-col gap-3">
            <header className="flex items-baseline gap-2 px-0.5">
                <h2 className="text-[15px] font-semibold">{investment.name}</h2>
                <span className="text-[13px] text-muted-foreground">
                    {investment.bank.name}
                </span>
                {investment.as_of && (
                    <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                        Snapshot {formatDate(investment.as_of)}
                    </span>
                )}
            </header>

            <StatStrip className="lg:grid-cols-3 xl:grid-cols-[1.5fr_repeat(4,minmax(0,1fr))]">
                <StatCell
                    label="Market value"
                    className="col-span-2 xl:col-span-1"
                >
                    <DoubleRule
                        weight="bold"
                        className="self-start font-display text-[28px] leading-[30px] font-extrabold tracking-[-0.03em]"
                    >
                        {formatMoney(value, currency)}
                    </DoubleRule>
                </StatCell>

                <StatCell label="Contributed">
                    <StatFigure>
                        {known ? formatAmount(contributed) : '—'}
                    </StatFigure>
                    <StatNote>
                        {known
                            ? 'Net transfers into the account'
                            : 'Record contributions as transactions'}
                    </StatNote>
                </StatCell>

                <StatCell label="Gain">
                    <StatFigure
                        className={cn(
                            known && gain > 0 && 'text-positive',
                            known && gain < 0 && 'text-negative',
                        )}
                    >
                        {known ? formatAmount(gain, { signed: true }) : '—'}
                    </StatFigure>
                    <StatNote>
                        {known
                            ? `${gain >= 0 ? '▲' : '▼'} ${formatPercent(Math.abs(gain / contributed))} on contributions`
                            : 'Needs contributions'}
                    </StatNote>
                </StatCell>

                <StatCell label="Return since start">
                    <StatFigure
                        className={cn(
                            performance !== null &&
                                performance > 0 &&
                                'text-positive',
                            performance !== null &&
                                performance < 0 &&
                                'text-negative',
                        )}
                    >
                        {performance === null
                            ? '—'
                            : `${performance > 0 ? '+' : ''}${formatPercent(performance)}`}
                    </StatFigure>
                    <StatNote>
                        {performance === null
                            ? 'Import the value history'
                            : 'Time-weighted, contributions aside'}
                    </StatNote>
                </StatCell>

                <StatCell label="Positions">
                    <StatFigure>{investment.positions.length}</StatFigure>
                    <StatNote>
                        Largest{' '}
                        {formatPercent(
                            (investment.positions[0]?.value ?? 0) /
                                Math.max(value, 1),
                        )}
                    </StatNote>
                </StatCell>
            </StatStrip>

            <Performance history={investment.history} />

            <div className="overflow-hidden rounded-md bg-card">
                <WeightBar
                    positions={investment.positions}
                    total={value}
                    colorOf={colorOf}
                />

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
                            <th className={th}>Fund</th>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-[92px] text-right md:table-cell',
                                )}
                            >
                                Units
                            </th>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-[96px] text-right lg:table-cell',
                                )}
                            >
                                Price
                            </th>
                            <th className={cn(th, 'w-[108px] text-right')}>
                                Value
                            </th>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-[108px] text-right md:table-cell',
                                )}
                            >
                                Contributed
                            </th>
                            <th className={cn(th, 'w-[124px] text-right')}>
                                Gain
                            </th>
                            <th
                                className={cn(
                                    th,
                                    'hidden w-[96px] text-right sm:table-cell',
                                )}
                            >
                                Weight
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {investment.positions.map((position, index) => (
                            <PositionRows
                                key={position.id}
                                position={position}
                                index={index}
                                weight={value > 0 ? position.value / value : 0}
                                color={colorOf(index)}
                            />
                        ))}
                    </tbody>
                    <tfoot className="border-t border-grid">
                        <tr>
                            <td className="hidden sm:table-cell" />
                            <td className={cn(td, 'h-10 font-semibold')}>
                                Total
                            </td>
                            <td className="hidden md:table-cell" />
                            <td className="hidden lg:table-cell" />
                            <td className={cn(td, 'h-10 text-right')}>
                                <DoubleRule className="font-mono font-medium tabular-nums">
                                    {formatAmount(value)}
                                </DoubleRule>
                            </td>
                            <td
                                className={cn(
                                    td,
                                    'hidden h-10 text-right font-mono tabular-nums md:table-cell',
                                )}
                            >
                                {totalCost === null
                                    ? '—'
                                    : formatAmount(totalCost)}
                            </td>
                            <td className={cn(td, 'h-10 text-right')}>
                                {totalCost !== null && (
                                    <Gain
                                        value={value}
                                        cost={totalCost}
                                        strong
                                    />
                                )}
                            </td>
                            <td
                                className={cn(
                                    td,
                                    'hidden h-10 text-right font-mono text-xs text-muted-foreground sm:table-cell',
                                )}
                            >
                                100%
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </section>
    );
}

/**
 * A holding as one row that unfolds into its purchase lots, the way Indexa
 * shows them: when it was bought, how many units, what they are worth today
 * and how much each one gains or loses.
 */
function PositionRows({
    position,
    index,
    weight,
    color,
}: {
    position: Position;
    index: number;
    weight: number;
    color: string;
}) {
    const [open, setOpen] = useState(false);
    // Indexa names end in the share class ("… - Institutional Plus"); keep it quieter.
    const [fund, shareClass] = position.name.split(/ - (?=[^-]+$)/);
    const sub = 'h-8 px-2.5 whitespace-nowrap bg-muted/30';

    return (
        <>
            <tr
                className={cn(
                    'cursor-pointer border-b border-grid hover:bg-patina/40',
                    open && 'bg-patina/30',
                )}
                onClick={() => setOpen(!open)}
            >
                <td className="hidden h-8 bg-muted/60 text-center font-mono text-[11px] text-muted-foreground sm:table-cell">
                    {index + 1}
                </td>
                <td className={cn(td, 'truncate')} title={position.name}>
                    <button
                        type="button"
                        aria-expanded={open}
                        className="mr-1 inline-flex size-4 items-center justify-center align-middle text-muted-foreground"
                        aria-label={
                            open
                                ? `Hide lots of ${fund}`
                                : `Show lots of ${fund}`
                        }
                    >
                        <ChevronRight
                            className={cn(
                                'size-3.5 transition-transform',
                                open && 'rotate-90',
                            )}
                        />
                    </button>
                    <span
                        aria-hidden
                        className="mr-2 inline-block size-2 rounded-[1px] align-middle"
                        style={{ backgroundColor: color }}
                    />
                    {fund}
                    {shareClass && (
                        <span className="ml-1.5 text-xs text-muted-foreground">
                            {shareClass}
                        </span>
                    )}
                </td>
                <td
                    className={cn(
                        td,
                        'hidden text-right font-mono text-xs tabular-nums md:table-cell',
                    )}
                >
                    {formatDecimal(position.units)}
                </td>
                <td
                    className={cn(
                        td,
                        'hidden text-right font-mono text-xs text-muted-foreground tabular-nums lg:table-cell',
                    )}
                >
                    {formatDecimal(position.price)}
                </td>
                <td
                    className={cn(
                        td,
                        'text-right font-mono font-medium tabular-nums',
                    )}
                >
                    {formatAmount(position.value)}
                </td>
                <td
                    className={cn(
                        td,
                        'hidden text-right font-mono text-xs tabular-nums md:table-cell',
                    )}
                >
                    {position.cost === null ? '—' : formatAmount(position.cost)}
                </td>
                <td className={cn(td, 'text-right')}>
                    {position.cost === null ? (
                        <span className="font-mono text-xs text-muted-foreground">
                            —
                        </span>
                    ) : (
                        <Gain value={position.value} cost={position.cost} />
                    )}
                </td>
                <td
                    className={cn(
                        td,
                        'relative hidden text-right font-mono text-xs tabular-nums sm:table-cell',
                    )}
                >
                    <span
                        aria-hidden
                        className="absolute inset-y-1.5 right-1 rounded-[1px]"
                        style={{
                            width: `max(0px, calc(${weight * 100}% - 8px))`,
                            backgroundColor: color,
                            opacity: 0.18,
                        }}
                    />
                    <span className="relative font-medium">
                        {formatPercent(weight)}
                    </span>
                </td>
            </tr>

            {open && position.lots.length > 0 && (
                <>
                    <tr className="border-b border-grid">
                        <td className="hidden bg-muted/60 sm:table-cell" />
                        <td
                            className={cn(
                                sub,
                                'font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase',
                            )}
                        >
                            <span className="pl-[42px]">Bought</span>
                            <span className="ml-3 tracking-normal normal-case">
                                {position.isin}
                            </span>
                        </td>
                        <td
                            className={cn(
                                sub,
                                'hidden text-right font-mono text-[11px] text-muted-foreground uppercase md:table-cell',
                            )}
                        >
                            Units
                        </td>
                        <td className={cn(sub, 'hidden lg:table-cell')} />
                        <td
                            className={cn(
                                sub,
                                'text-right font-mono text-[11px] text-muted-foreground uppercase',
                            )}
                        >
                            Value
                        </td>
                        <td
                            className={cn(
                                sub,
                                'hidden text-right font-mono text-[11px] text-muted-foreground uppercase md:table-cell',
                            )}
                        >
                            Cost
                        </td>
                        <td
                            className={cn(
                                sub,
                                'text-right font-mono text-[11px] text-muted-foreground uppercase',
                            )}
                        >
                            Latent gain
                        </td>
                        <td className={cn(sub, 'hidden sm:table-cell')} />
                    </tr>
                    {position.lots.map((lot) => (
                        <tr key={lot.id} className="border-b border-grid">
                            <td className="hidden bg-muted/60 sm:table-cell" />
                            <td
                                className={cn(
                                    sub,
                                    'font-mono text-xs text-muted-foreground',
                                )}
                            >
                                <span className="pl-[42px]">
                                    {formatDate(lot.date)}
                                </span>
                            </td>
                            <td
                                className={cn(
                                    sub,
                                    'hidden text-right font-mono text-xs tabular-nums md:table-cell',
                                )}
                            >
                                {formatDecimal(lot.units)}
                            </td>
                            <td className={cn(sub, 'hidden lg:table-cell')} />
                            <td
                                className={cn(
                                    sub,
                                    'text-right font-mono text-xs tabular-nums',
                                )}
                            >
                                {formatAmount(lot.value)}
                            </td>
                            <td
                                className={cn(
                                    sub,
                                    'hidden text-right font-mono text-xs text-muted-foreground tabular-nums md:table-cell',
                                )}
                            >
                                {formatAmount(lot.cost)}
                            </td>
                            <td className={cn(sub, 'text-right')}>
                                <Gain value={lot.value} cost={lot.cost} />
                            </td>
                            <td className={cn(sub, 'hidden sm:table-cell')} />
                        </tr>
                    ))}
                </>
            )}

            {open && position.lots.length === 0 && (
                <tr className="border-b border-grid">
                    <td className="hidden bg-muted/60 sm:table-cell" />
                    <td colSpan={7} className="bg-muted/30 px-2.5 py-2.5">
                        <CostForm position={position} />
                    </td>
                </tr>
            )}
        </>
    );
}

/** Gain or loss in money, with its percentage on what went in. */
function Gain({
    value,
    cost,
    strong = false,
}: {
    value: number;
    cost: number;
    strong?: boolean;
}) {
    const gain = value - cost;

    return (
        <span
            className={cn(
                'inline-flex items-baseline justify-end gap-1.5 font-mono tabular-nums',
                strong ? 'font-medium' : 'text-xs',
                gain > 0 && 'text-positive',
                gain < 0 && 'text-negative',
            )}
        >
            {formatAmount(gain, { signed: true })}
            {cost > 0 && (
                <span className="text-[11px] opacity-75">
                    {gain >= 0 ? '+' : ''}
                    {formatPercent(gain / cost)}
                </span>
            )}
        </span>
    );
}

/** Without lots, what went into the fund is entered by hand. */
function CostForm({ position }: { position: Position }) {
    return (
        <Form
            {...PositionController.update.form(position)}
            options={{ preserveScroll: true }}
            className="flex flex-wrap items-center gap-2 pl-[42px]"
        >
            {({ processing, errors }) => (
                <>
                    <label
                        htmlFor={`cost-${position.id}`}
                        className="text-xs text-muted-foreground"
                    >
                        Contributed to this fund
                    </label>
                    <Input
                        id={`cost-${position.id}`}
                        name="cost"
                        inputMode="decimal"
                        defaultValue={
                            position.cost === null
                                ? ''
                                : (position.cost / 100).toFixed(2)
                        }
                        placeholder="0.00"
                        className="h-7 w-32 font-mono text-xs"
                    />
                    <Button size="sm" className="h-7" disabled={processing}>
                        Save
                    </Button>
                    <span className="text-xs text-muted-foreground">
                        Indexa's export has no cost per fund.
                    </span>
                    <InputError message={errors.cost} />
                </>
            )}
        </Form>
    );
}

/** The portfolio as one 100% bar, one segment per fund. */
function WeightBar({
    positions,
    total,
    colorOf,
}: {
    positions: Position[];
    total: number;
    colorOf: (index: number) => string;
}) {
    if (total <= 0) {
        return null;
    }

    return (
        <div className="px-2.5 pt-3 pb-3">
            <div className="flex h-7 gap-[2px] overflow-hidden rounded-[2px]">
                {positions.map((position, index) => (
                    <div
                        key={position.id}
                        title={`${position.name}: ${formatPercent(position.value / total)}`}
                        className="min-w-0.5"
                        style={{
                            flexGrow: position.value,
                            flexBasis: 0,
                            backgroundColor: colorOf(index),
                        }}
                    />
                ))}
            </div>
        </div>
    );
}
