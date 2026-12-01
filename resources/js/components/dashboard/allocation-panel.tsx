import { Link } from '@inertiajs/react';
import { Fragment } from 'react';
import { Amount } from '@/components/ledger/amount';
import { DoubleRule } from '@/components/ledger/double-rule';
import type { Allocation, AllocationNode } from '@/lib/allocation';
import { tint } from '@/lib/allocation';
import { formatAmount, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import { index as accountsIndex } from '@/routes/accounts';
import { cell as td, headCell as th } from '@/components/ledger/table';

/**
 * Where the money sits: one 100% bar split by bank and, inside each bank, by
 * account; then the same tree as a table with two share columns side by side,
 * "% of everything" and "% of its bank".
 */
export function AllocationPanel({
    allocation,
    showCurrency,
}: {
    allocation: Allocation;
    showCurrency: boolean;
}) {
    return (
        <section className="overflow-hidden rounded-md bg-card">
            <header className="flex h-[38px] items-center justify-between px-2.5">
                <h2 className="text-[13px] font-semibold">
                    Allocation
                    {showCurrency && (
                        <span className="ml-1.5 font-mono text-[11px] font-normal text-muted-foreground">
                            {allocation.currency}
                        </span>
                    )}
                </h2>
                <Link
                    href={accountsIndex()}
                    className="rounded-sm bg-muted px-2 py-0.5 text-xs font-medium hover:bg-secondary"
                >
                    Manage
                </Link>
            </header>

            {allocation.assets > 0 && <StackedBar groups={allocation.groups} />}

            <table className="w-full table-fixed border-collapse text-[13px]">
                <thead className="bg-muted/60">
                    <tr>
                        <th className={cn(th, 'text-left')}>Bank / account</th>
                        <th className={cn(th, 'w-[96px] text-right')}>
                            Balance
                        </th>
                        <th className={cn(th, 'w-[76px] text-right')}>
                            % Total
                        </th>
                        <th className={cn(th, 'w-[76px] text-right')}>
                            % Bank
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {allocation.groups.map((group) => (
                        <Fragment key={group.id}>
                            <GroupRow group={group} />
                            {group.children.map((child) => (
                                <ChildRow key={child.id} node={child} />
                            ))}
                        </Fragment>
                    ))}
                </tbody>
                <tfoot className="border-t border-grid">
                    <tr>
                        <td className={cn(td, 'h-10 font-semibold')}>
                            Total assets
                        </td>
                        <td className={cn(td, 'h-10 text-right')}>
                            <DoubleRule className="font-mono font-medium tabular-nums">
                                {formatAmount(allocation.assets)}
                            </DoubleRule>
                        </td>
                        <td
                            className={cn(
                                td,
                                'h-10 text-right font-mono text-xs text-muted-foreground',
                            )}
                        >
                            {allocation.assets > 0 ? '100%' : '—'}
                        </td>
                        <td />
                    </tr>
                    {allocation.debts < 0 && (
                        <tr>
                            <td
                                colSpan={4}
                                className="px-2.5 pb-2.5 text-xs text-muted-foreground"
                            >
                                Shares leave out{' '}
                                <Amount
                                    cents={allocation.debts}
                                    kind="balance"
                                />{' '}
                                in debt, shown in red.
                            </td>
                        </tr>
                    )}
                </tfoot>
            </table>
        </section>
    );
}

/** A 100% bar: banks side by side, each one split into its accounts. */
function StackedBar({ groups }: { groups: AllocationNode[] }) {
    const held = groups.filter((g) => g.value > 0);

    return (
        <div className="px-2.5 pb-3">
            <div className="flex h-7 gap-[3px]">
                {held.map((group) => (
                    <div
                        key={group.id}
                        className="flex min-w-1 gap-px overflow-hidden rounded-[2px]"
                        style={{ flexGrow: group.value, flexBasis: 0 }}
                    >
                        {group.children
                            .filter((c) => c.value > 0)
                            .map((child) => (
                                <div
                                    key={child.id}
                                    title={`${group.name} · ${child.name}: ${formatPercent(child.share ?? 0)} of total, ${formatPercent(child.parentShare ?? 0)} of ${group.name}`}
                                    className="min-w-0.5"
                                    style={{
                                        flexGrow: child.value,
                                        flexBasis: 0,
                                        backgroundColor: child.color,
                                        opacity: tint(child.rank),
                                    }}
                                />
                            ))}
                    </div>
                ))}
            </div>
            <div className="mt-1.5 flex gap-[3px]">
                {held.map((group) => (
                    <div
                        key={group.id}
                        className="min-w-0 truncate font-mono text-[11px] text-muted-foreground"
                        style={{ flexGrow: group.value, flexBasis: 0 }}
                    >
                        <span className="font-medium text-foreground">
                            {formatShare(group.share)}
                        </span>{' '}
                        {group.name}
                    </div>
                ))}
            </div>
        </div>
    );
}

function GroupRow({ group }: { group: AllocationNode }) {
    return (
        <tr className="border-t border-grid first:border-t-0">
            <td className={cn(td, 'truncate font-semibold')}>
                <span
                    aria-hidden
                    className="mr-2 inline-block size-2 rounded-[1px] align-middle"
                    style={{ backgroundColor: group.color }}
                />
                {group.name}
            </td>
            <td className={cn(td, 'text-right font-medium')}>
                <Amount cents={group.value} kind="balance" />
            </td>
            <ShareCell share={group.share} color={group.color} strong />
            <td
                className={cn(
                    td,
                    'text-right font-mono text-xs text-muted-foreground',
                )}
            >
                —
            </td>
        </tr>
    );
}

function ChildRow({ node }: { node: AllocationNode }) {
    return (
        <tr>
            <td className={cn(td, 'truncate pl-[26px] text-muted-foreground')}>
                {node.name}
            </td>
            <td className={cn(td, 'text-right')}>
                <Amount cents={node.value} kind="balance" />
            </td>
            <ShareCell share={node.share} />
            <ShareCell
                share={node.parentShare}
                color={node.color}
                opacity={tint(node.rank)}
            />
        </tr>
    );
}

/**
 * A percentage with a spreadsheet-style data bar filling the cell behind it.
 */
function ShareCell({
    share,
    color,
    opacity = 1,
    strong = false,
}: {
    share: number | null;
    color?: string;
    opacity?: number;
    strong?: boolean;
}) {
    return (
        <td
            className={cn(
                td,
                'relative text-right font-mono text-xs tabular-nums',
            )}
        >
            {share !== null && color && (
                <span
                    aria-hidden
                    className="absolute inset-y-1.5 right-1 rounded-[1px]"
                    style={{
                        width: `max(0px, calc(${share * 100}% - 8px))`,
                        backgroundColor: color,
                        opacity: opacity * 0.18,
                    }}
                />
            )}
            <span
                className={cn(
                    'relative',
                    strong
                        ? 'font-medium text-foreground'
                        : 'text-muted-foreground',
                )}
            >
                {formatShare(share)}
            </span>
        </td>
    );
}

function formatShare(share: number | null): string {
    return share === null ? '—' : formatPercent(share);
}
