import { Pencil, Trash2 } from 'lucide-react';
import { Fragment } from 'react';
import AccountController from '@/actions/App/Http/Controllers/AccountController';
import AccountDialog from '@/components/account-dialog';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import { Amount } from '@/components/ledger/amount';
import { DoubleRule } from '@/components/ledger/double-rule';
import { cell as td, headCell as th } from '@/components/ledger/table';
import { formatAmount, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Account } from '@/types';

type Group = {
    key: string;
    bank: string;
    currency: string;
    accounts: Account[];
    total: number;
};

/**
 * The user's accounts grouped by bank: each bank with its balance and share of
 * everything, each account with its balance and share of its bank.
 */
export function AccountsByBank({
    accounts,
    defaultAccountId,
}: {
    accounts: Account[];
    defaultAccountId: string | null;
}) {
    const balance = (a: Account) => a.balance ?? 0;
    const groups = Object.values(
        accounts.reduce<Record<string, Group>>((all, account) => {
            const key = `${account.bank.id}|${account.currency}`;
            all[key] ??= {
                key,
                bank: account.bank.name,
                currency: account.currency,
                accounts: [],
                total: 0,
            };
            all[key].accounts.push(account);
            all[key].total += balance(account);

            return all;
        }, {}),
    ).sort((a, b) => a.currency.localeCompare(b.currency) || b.total - a.total);

    const totals = groups.reduce<Record<string, number>>((all, g) => {
        all[g.currency] = (all[g.currency] ?? 0) + g.total;

        return all;
    }, {});
    const multiCurrency = Object.keys(totals).length > 1;

    return (
        <section className="overflow-hidden rounded-md bg-card">
            <table className="w-full table-fixed border-collapse text-[13px]">
                <thead className="bg-muted/60">
                    <tr>
                        <th className={th}>Bank / account</th>
                        <th
                            className={cn(th, 'hidden w-[190px] md:table-cell')}
                        >
                            IBAN
                        </th>
                        <th className={cn(th, 'w-[120px] text-right')}>
                            Balance
                        </th>
                        <th
                            className={cn(
                                th,
                                'hidden w-[96px] text-right sm:table-cell',
                            )}
                        >
                            Share
                        </th>
                        <th className="w-[64px]" />
                    </tr>
                </thead>
                <tbody>
                    {groups.map((group) => {
                        const all = totals[group.currency];

                        return (
                            <Fragment key={group.key}>
                                <tr className="border-t border-grid bg-muted/30 first:border-t-0">
                                    <td
                                        className={cn(
                                            td,
                                            'h-9 truncate font-semibold',
                                        )}
                                    >
                                        {group.bank}
                                        <span className="ml-2 font-mono text-[11px] font-normal text-muted-foreground">
                                            {group.accounts.length}{' '}
                                            {group.accounts.length === 1
                                                ? 'account'
                                                : 'accounts'}
                                            {multiCurrency &&
                                                ` · ${group.currency}`}
                                        </span>
                                    </td>
                                    <td className="hidden md:table-cell" />
                                    <td
                                        className={cn(
                                            td,
                                            'h-9 text-right font-medium',
                                        )}
                                    >
                                        <Amount
                                            cents={group.total}
                                            kind="balance"
                                        />
                                    </td>
                                    <td
                                        className={cn(
                                            td,
                                            'relative hidden h-9 text-right font-mono text-xs tabular-nums sm:table-cell',
                                        )}
                                    >
                                        <ShareBar
                                            share={
                                                all > 0 && group.total > 0
                                                    ? group.total / all
                                                    : null
                                            }
                                            strong
                                        />
                                    </td>
                                    <td />
                                </tr>
                                {group.accounts
                                    .slice()
                                    .sort((a, b) => balance(b) - balance(a))
                                    .map((account) => (
                                        <tr
                                            key={account.id}
                                            className="group border-t border-grid hover:bg-patina/40"
                                        >
                                            <td
                                                className={cn(
                                                    td,
                                                    'truncate pl-6',
                                                )}
                                            >
                                                {account.name}
                                                {account.id ===
                                                    defaultAccountId && (
                                                    <span className="ml-2 rounded-sm bg-patina px-1.5 py-px text-[11px] font-medium text-primary">
                                                        Default
                                                    </span>
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    td,
                                                    'hidden truncate font-mono text-xs text-muted-foreground md:table-cell',
                                                )}
                                            >
                                                {account.iban ?? '—'}
                                            </td>
                                            <td
                                                className={cn(td, 'text-right')}
                                            >
                                                <Amount
                                                    cents={balance(account)}
                                                    kind="balance"
                                                />
                                            </td>
                                            <td
                                                className={cn(
                                                    td,
                                                    'relative hidden text-right font-mono text-xs tabular-nums sm:table-cell',
                                                )}
                                            >
                                                <ShareBar
                                                    share={
                                                        group.total > 0 &&
                                                        balance(account) > 0
                                                            ? balance(account) /
                                                              group.total
                                                            : null
                                                    }
                                                />
                                            </td>
                                            <td className="pr-1.5">
                                                <div className="flex justify-end gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                                                    <AccountDialog
                                                        account={account}
                                                        isDefault={
                                                            account.id ===
                                                            defaultAccountId
                                                        }
                                                    >
                                                        <button
                                                            type="button"
                                                            aria-label={`Edit ${account.name}`}
                                                            className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                        >
                                                            <Pencil className="size-3.5" />
                                                        </button>
                                                    </AccountDialog>
                                                    <ConfirmDeleteDialog
                                                        title={`Delete ${account.name}?`}
                                                        description="All of its transactions will be permanently deleted too. This cannot be undone."
                                                        action={AccountController.destroy.form(
                                                            account,
                                                        )}
                                                    >
                                                        <button
                                                            type="button"
                                                            aria-label={`Delete ${account.name}`}
                                                            className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-negative"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    </ConfirmDeleteDialog>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                            </Fragment>
                        );
                    })}
                </tbody>
                <tfoot className="border-t border-grid">
                    {Object.entries(totals).map(([currency, total]) => (
                        <tr key={currency}>
                            <td className={cn(td, 'h-10 font-semibold')}>
                                Total{multiCurrency && ` ${currency}`}
                            </td>
                            <td className="hidden md:table-cell" />
                            <td className={cn(td, 'h-10 text-right')}>
                                <DoubleRule
                                    className={cn(
                                        'font-mono font-medium tabular-nums',
                                        total < 0 && 'text-negative',
                                    )}
                                >
                                    {formatAmount(total)}
                                </DoubleRule>
                            </td>
                            <td
                                className={cn(
                                    td,
                                    'hidden h-10 text-right font-mono text-xs text-muted-foreground sm:table-cell',
                                )}
                            >
                                100%
                            </td>
                            <td />
                        </tr>
                    ))}
                </tfoot>
            </table>
        </section>
    );
}

/** A percentage with a spreadsheet-style bar filling the cell behind it. */
function ShareBar({
    share,
    strong = false,
}: {
    share: number | null;
    strong?: boolean;
}) {
    if (share === null) {
        return <span className="text-muted-foreground">—</span>;
    }

    return (
        <>
            <span
                aria-hidden
                className={cn(
                    'absolute inset-y-1.5 right-1 rounded-[1px]',
                    strong ? 'bg-primary/20' : 'bg-foreground/10',
                )}
                style={{ width: `max(0px, calc(${share * 100}% - 8px))` }}
            />
            <span
                className={cn(
                    'relative',
                    strong ? 'font-medium' : 'text-muted-foreground',
                )}
            >
                {formatPercent(share)}
            </span>
        </>
    );
}
