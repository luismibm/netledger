import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeftRight,
    ChevronLeft,
    ChevronRight,
    Pencil,
    Plus,
    Repeat,
    Trash2,
} from 'lucide-react';
import TransactionController from '@/actions/App/Http/Controllers/TransactionController';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import { Amount } from '@/components/ledger/amount';
import { DoubleRule } from '@/components/ledger/double-rule';
import TransactionDialog from '@/components/transaction-dialog';
import { CategoryBreakdown } from '@/components/transactions/category-breakdown';
import { MonthStrip } from '@/components/transactions/month-strip';
import { PlanPanel } from '@/components/transactions/plan-panel';
import { Button } from '@/components/ui/button';
import { formatAmount, formatShortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { index as accountsIndex } from '@/routes/accounts';
import { index } from '@/routes/transactions';
import type {
    Category,
    CategorySpending,
    AccountOption,
    MonthSummary,
    Occurrence,
    Recurrence,
    Transaction,
} from '@/types';
import { cell as td, headCell as th } from '@/components/ledger/table';

export default function Transactions({
    month,
    transactions,
    occurrences,
    summary,
    spending,
    categories,
    recurrences,
    accounts,
    defaultAccountId,
}: {
    month: string;
    transactions: Transaction[];
    occurrences: Occurrence[];
    summary: MonthSummary[];
    spending: CategorySpending[];
    categories: Category[];
    recurrences: Recurrence[];
    accounts: AccountOption[];
    defaultAccountId: string | null;
}) {
    const first = new Date(`${month}-01T00:00:00`);
    const label = first.toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
    });
    const shift = (months: number) => {
        const d = new Date(first);
        d.setMonth(d.getMonth() + months);

        return d.toLocaleDateString('en-CA').slice(0, 7);
    };
    const thisMonth = new Date().toLocaleDateString('en-CA').slice(0, 7);
    const currencies = new Set(transactions.map((t) => t.account.currency));
    const net = transactions.reduce((sum, t) => sum + t.amount, 0);

    return (
        <>
            <Head title="Transactions" />

            <div className="flex flex-1 flex-col gap-3 p-3 md:p-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1">
                        <Link
                            href={index({ query: { month: shift(-1) } })}
                            className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label="Previous month"
                            preserveScroll
                        >
                            <ChevronLeft className="size-4" />
                        </Link>
                        <h1 className="min-w-36 text-center text-[15px] font-semibold first-letter:uppercase">
                            {label}
                        </h1>
                        <Link
                            href={index({ query: { month: shift(1) } })}
                            className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label="Next month"
                            preserveScroll
                        >
                            <ChevronRight className="size-4" />
                        </Link>
                        {month !== thisMonth && (
                            <Link
                                href={index()}
                                className="ml-1 rounded-sm bg-muted px-2 py-0.5 text-xs font-medium hover:bg-secondary"
                            >
                                Today
                            </Link>
                        )}
                    </div>

                    {accounts.length > 0 && (
                        <TransactionDialog
                            categories={categories}
                            accounts={accounts}
                            defaultAccountId={defaultAccountId}
                        >
                            <Button
                                size="sm"
                                data-test="new-transaction-button"
                            >
                                <Plus />
                                New transaction
                            </Button>
                        </TransactionDialog>
                    )}
                </div>

                {accounts.length === 0 ? (
                    <div className="mx-auto mt-8 max-w-sm rounded-md bg-card p-8 text-center">
                        <p className="font-medium">You have no accounts yet</p>
                        <p className="mt-1 mb-4 text-sm text-muted-foreground">
                            Create an account before registering transactions.
                        </p>
                        <Button asChild size="sm">
                            <Link href={accountsIndex()}>Go to accounts</Link>
                        </Button>
                    </div>
                ) : (
                    <>
                        {summary.map((s) => (
                            <MonthStrip
                                key={s.currency}
                                summary={s}
                                label={first.toLocaleDateString(undefined, {
                                    month: 'short',
                                })}
                                showCurrency={summary.length > 1}
                            />
                        ))}

                        <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_400px]">
                            <section className="min-w-0 overflow-hidden rounded-md bg-card">
                                <header className="flex h-[38px] items-center gap-2 px-2.5">
                                    <h2 className="text-[13px] font-semibold">
                                        Transactions
                                    </h2>
                                    <span className="font-mono text-[11px] text-muted-foreground">
                                        {transactions.length}
                                    </span>
                                </header>

                                {transactions.length === 0 ? (
                                    <p className="px-2.5 pb-4 text-[13px] text-muted-foreground">
                                        Nothing registered in {label}.
                                    </p>
                                ) : (
                                    <table className="w-full table-fixed border-collapse text-[13px]">
                                        <thead className="bg-muted/60">
                                            <tr>
                                                <th
                                                    className={cn(
                                                        th,
                                                        'w-[76px]',
                                                    )}
                                                >
                                                    Date ↓
                                                </th>
                                                <th className={th}>
                                                    Description
                                                </th>
                                                <th
                                                    className={cn(
                                                        th,
                                                        'hidden w-[150px] md:table-cell',
                                                    )}
                                                >
                                                    Account
                                                </th>
                                                <th
                                                    className={cn(
                                                        th,
                                                        'w-[110px] text-right',
                                                    )}
                                                >
                                                    Amount
                                                </th>
                                                <th className="w-[64px]" />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {transactions.map((transaction) => (
                                                <tr
                                                    key={transaction.id}
                                                    className="group border-t border-grid hover:bg-patina/40"
                                                >
                                                    <td
                                                        className={cn(
                                                            td,
                                                            'font-mono text-xs text-muted-foreground',
                                                        )}
                                                    >
                                                        {formatShortDate(
                                                            transaction.date,
                                                        )}
                                                    </td>
                                                    <td
                                                        className={cn(
                                                            td,
                                                            'truncate',
                                                        )}
                                                    >
                                                        {transaction.transfer_id && (
                                                            <ArrowLeftRight
                                                                className="mr-1.5 inline size-3 align-[-1px] text-muted-foreground"
                                                                aria-label="Transfer between your accounts"
                                                            />
                                                        )}
                                                        {transaction.recurrence_id && (
                                                            <Repeat
                                                                className="mr-1.5 inline size-3 align-[-1px] text-muted-foreground"
                                                                aria-label="From a recurring item"
                                                            />
                                                        )}
                                                        {
                                                            transaction.description
                                                        }
                                                        {transaction.category && (
                                                            <span className="ml-2 text-xs text-muted-foreground">
                                                                {
                                                                    transaction
                                                                        .category
                                                                        .name
                                                                }
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td
                                                        className={cn(
                                                            td,
                                                            'hidden truncate text-xs text-muted-foreground md:table-cell',
                                                        )}
                                                    >
                                                        {
                                                            transaction.account
                                                                .name
                                                        }
                                                    </td>
                                                    <td
                                                        className={cn(
                                                            td,
                                                            'text-right font-medium',
                                                        )}
                                                    >
                                                        <Amount
                                                            cents={
                                                                transaction.amount
                                                            }
                                                            kind={
                                                                transaction.transfer_id
                                                                    ? 'transfer'
                                                                    : 'movement'
                                                            }
                                                        />
                                                    </td>
                                                    <td className="pr-1.5">
                                                        <div className="flex justify-end gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                                                            <TransactionDialog
                                                                transaction={
                                                                    transaction
                                                                }
                                                            >
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Edit ${transaction.description}`}
                                                                    className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                                >
                                                                    <Pencil className="size-3.5" />
                                                                </button>
                                                            </TransactionDialog>
                                                            <ConfirmDeleteDialog
                                                                title={`Delete ${transaction.description}?`}
                                                                description="This cannot be undone and the account balance will change."
                                                                action={TransactionController.destroy.form(
                                                                    transaction,
                                                                )}
                                                            >
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Delete ${transaction.description}`}
                                                                    className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-negative"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </button>
                                                            </ConfirmDeleteDialog>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        {currencies.size === 1 && (
                                            <tfoot className="border-t border-grid">
                                                <tr>
                                                    <td
                                                        colSpan={2}
                                                        className={cn(
                                                            td,
                                                            'h-10 font-semibold',
                                                        )}
                                                    >
                                                        Net{' '}
                                                        {first.toLocaleDateString(
                                                            undefined,
                                                            { month: 'long' },
                                                        )}
                                                    </td>
                                                    <td className="hidden md:table-cell" />
                                                    <td
                                                        className={cn(
                                                            td,
                                                            'h-10 text-right',
                                                        )}
                                                    >
                                                        <DoubleRule className="font-mono font-medium tabular-nums">
                                                            {formatAmount(net, {
                                                                signed: true,
                                                            })}
                                                        </DoubleRule>
                                                    </td>
                                                    <td />
                                                </tr>
                                            </tfoot>
                                        )}
                                    </table>
                                )}
                            </section>

                            <div className="flex flex-col gap-3">
                                <PlanPanel
                                    categories={categories}
                                    occurrences={occurrences}
                                    recurrences={recurrences}
                                    accounts={accounts}
                                    defaultAccountId={defaultAccountId}
                                />
                                {summary.map((s) => (
                                    <CategoryBreakdown
                                        key={s.currency}
                                        spending={spending}
                                        summary={s}
                                    />
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}

Transactions.layout = {
    breadcrumbs: [
        {
            title: 'Transactions',
            href: index(),
        },
    ],
};
