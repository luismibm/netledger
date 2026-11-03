import { Head, Link } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import TransactionController from '@/actions/App/Http/Controllers/TransactionController';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import Heading from '@/components/heading';
import TransactionDialog from '@/components/transaction-dialog';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatDate, formatMoney } from '@/lib/format';
import { index as accountsIndex } from '@/routes/accounts';
import { index } from '@/routes/transactions';
import type { AccountOption, Paginated, Transaction } from '@/types';

export default function Transactions({
    transactions,
    accounts,
    defaultAccountId,
}: {
    transactions: Paginated<Transaction>;
    accounts: AccountOption[];
    defaultAccountId: string | null;
}) {
    return (
        <>
            <Head title="Transactions" />

            <div className="flex flex-1 flex-col gap-6 p-4">
                <div className="flex items-start justify-between gap-4">
                    <Heading
                        title="Transactions"
                        description="Everything that moved in and out of your accounts"
                    />

                    {accounts.length > 0 && (
                        <TransactionDialog
                            accounts={accounts}
                            defaultAccountId={defaultAccountId}
                        >
                            <Button data-test="new-transaction-button">
                                <Plus />
                                New transaction
                            </Button>
                        </TransactionDialog>
                    )}
                </div>

                {accounts.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-8 text-center">
                        <p className="font-medium">You have no accounts yet</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Create an account before registering transactions.
                        </p>
                        <Button asChild className="mt-4">
                            <Link href={accountsIndex()}>Go to accounts</Link>
                        </Button>
                    </div>
                ) : transactions.data.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-8 text-center">
                        <p className="font-medium">No transactions yet</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Register your first one with the button above.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="rounded-lg border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead className="hidden sm:table-cell">
                                            Account
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Amount
                                        </TableHead>
                                        <TableHead className="w-24" />
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {transactions.data.map((transaction) => (
                                        <TableRow key={transaction.id}>
                                            <TableCell className="whitespace-nowrap text-muted-foreground">
                                                {formatDate(transaction.date)}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {transaction.description}
                                            </TableCell>
                                            <TableCell className="hidden text-muted-foreground sm:table-cell">
                                                {transaction.account.name}
                                            </TableCell>
                                            <TableCell
                                                className={cn(
                                                    'text-right tabular-nums',
                                                    transaction.amount < 0
                                                        ? 'text-red-600 dark:text-red-400'
                                                        : 'text-emerald-600 dark:text-emerald-400',
                                                )}
                                            >
                                                {formatMoney(
                                                    transaction.amount,
                                                    transaction.account
                                                        .currency,
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex justify-end gap-1">
                                                    <TransactionDialog
                                                        transaction={
                                                            transaction
                                                        }
                                                    >
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Edit ${transaction.description}`}
                                                        >
                                                            <Pencil />
                                                        </Button>
                                                    </TransactionDialog>

                                                    <ConfirmDeleteDialog
                                                        title={`Delete ${transaction.description}?`}
                                                        description="This cannot be undone and the account balance will change."
                                                        action={TransactionController.destroy.form(
                                                            transaction,
                                                        )}
                                                    >
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            aria-label={`Delete ${transaction.description}`}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </ConfirmDeleteDialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                            <p className="text-sm text-muted-foreground">
                                {transactions.from}–{transactions.to} of{' '}
                                {transactions.total}
                            </p>

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild={!!transactions.prev_page_url}
                                    disabled={!transactions.prev_page_url}
                                >
                                    {transactions.prev_page_url ? (
                                        <Link
                                            href={transactions.prev_page_url}
                                            preserveScroll
                                        >
                                            Previous
                                        </Link>
                                    ) : (
                                        'Previous'
                                    )}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild={!!transactions.next_page_url}
                                    disabled={!transactions.next_page_url}
                                >
                                    {transactions.next_page_url ? (
                                        <Link
                                            href={transactions.next_page_url}
                                            preserveScroll
                                        >
                                            Next
                                        </Link>
                                    ) : (
                                        'Next'
                                    )}
                                </Button>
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
