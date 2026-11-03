import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as accountsIndex } from '@/routes/accounts';
import { index as transactionsIndex } from '@/routes/transactions';
import type { Account, DashboardSummary, Transaction } from '@/types';

export default function Dashboard({
    summary,
    accounts,
    recent,
}: {
    summary: DashboardSummary[];
    accounts: Account[];
    recent: Transaction[];
}) {
    if (accounts.length === 0) {
        return (
            <>
                <Head title="Dashboard" />

                <div className="flex flex-1 items-center justify-center p-4">
                    <div className="max-w-sm rounded-lg border border-dashed p-8 text-center">
                        <p className="font-medium">Nothing to show yet</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Create an account and register some transactions to
                            see your balance here.
                        </p>
                        <Button asChild className="mt-4">
                            <Link href={accountsIndex()}>Go to accounts</Link>
                        </Button>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-1 flex-col gap-10 p-4">
                {summary.map((currency) => (
                    <section key={currency.currency} className="space-y-6">
                        {summary.length > 1 && (
                            <h2 className="text-sm font-medium text-muted-foreground">
                                {currency.currency}
                            </h2>
                        )}

                        <div>
                            <p className="text-sm text-muted-foreground">
                                Total balance
                            </p>
                            <p
                                className={cn(
                                    'text-5xl font-semibold tracking-tight',
                                    currency.balance < 0 &&
                                        'text-red-600 dark:text-red-400',
                                )}
                            >
                                {formatMoney(
                                    currency.balance,
                                    currency.currency,
                                )}
                            </p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Card>
                                <CardHeader>
                                    <CardDescription>
                                        Income this month
                                    </CardDescription>
                                    <CardTitle className="text-2xl">
                                        {formatMoney(
                                            currency.income,
                                            currency.currency,
                                        )}
                                    </CardTitle>
                                </CardHeader>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardDescription>
                                        Expenses this month
                                    </CardDescription>
                                    <CardTitle className="text-2xl">
                                        {formatMoney(
                                            currency.expenses,
                                            currency.currency,
                                        )}
                                    </CardTitle>
                                </CardHeader>
                            </Card>
                        </div>
                    </section>
                ))}

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader className="flex flex-row items-start justify-between gap-4">
                            <div className="space-y-1.5">
                                <CardTitle>Latest transactions</CardTitle>
                                <CardDescription>
                                    The five most recent movements
                                </CardDescription>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={transactionsIndex()}>View all</Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {recent.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No transactions yet.
                                </p>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead className="text-right">
                                                Amount
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {recent.map((transaction) => (
                                            <TableRow key={transaction.id}>
                                                <TableCell className="whitespace-nowrap text-muted-foreground">
                                                    {formatDate(
                                                        transaction.date,
                                                    )}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {transaction.description}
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
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-start justify-between gap-4">
                            <div className="space-y-1.5">
                                <CardTitle>Accounts</CardTitle>
                                <CardDescription>
                                    Current balance of each account
                                </CardDescription>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={accountsIndex()}>Manage</Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Account</TableHead>
                                        <TableHead className="text-right">
                                            Balance
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {accounts.map((account) => (
                                        <TableRow key={account.id}>
                                            <TableCell>
                                                <span className="font-medium">
                                                    {account.name}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    {' '}
                                                    · {account.bank.name}
                                                </span>
                                            </TableCell>
                                            <TableCell
                                                className={cn(
                                                    'text-right tabular-nums',
                                                    (account.balance ?? 0) <
                                                        0 &&
                                                        'text-red-600 dark:text-red-400',
                                                )}
                                            >
                                                {formatMoney(
                                                    account.balance ?? 0,
                                                    account.currency,
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
