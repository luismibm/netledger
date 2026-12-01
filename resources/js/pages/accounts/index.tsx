import { Head } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import BankController from '@/actions/App/Http/Controllers/BankController';
import { AccountsByBank } from '@/components/accounts/accounts-by-bank';
import AccountDialog from '@/components/account-dialog';
import BankDialog from '@/components/bank-dialog';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { index } from '@/routes/accounts';
import type { Account, Bank } from '@/types';

export default function Accounts({
    banks,
    accounts,
    defaultAccountId,
    can,
}: {
    banks: Bank[];
    accounts: Account[];
    defaultAccountId: string | null;
    can: { manageBanks: boolean };
}) {
    return (
        <>
            <Head title="Accounts" />

            <div className="flex flex-1 flex-col gap-10 p-4">
                <section className="space-y-3">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h1 className="text-[15px] font-semibold">
                                Accounts
                            </h1>
                            <p className="text-[13px] text-muted-foreground">
                                Grouped by bank, with what each one holds.
                            </p>
                        </div>
                        <AccountDialog>
                            <Button size="sm" data-test="new-account-button">
                                <Plus />
                                New account
                            </Button>
                        </AccountDialog>
                    </div>

                    {accounts.length === 0 ? (
                        <div className="rounded-md bg-card p-8 text-center">
                            <p className="font-medium">No accounts yet</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Create your first one with the button above.
                            </p>
                        </div>
                    ) : (
                        <AccountsByBank
                            accounts={accounts}
                            defaultAccountId={defaultAccountId}
                        />
                    )}
                </section>

                {can.manageBanks && (
                    <section className="space-y-6">
                        <div className="flex items-start justify-between gap-4">
                            <Heading
                                variant="small"
                                title="Banks"
                                description="The shared catalog every user picks from"
                            />

                            <BankDialog>
                                <Button
                                    variant="outline"
                                    data-test="new-bank-button"
                                >
                                    <Plus />
                                    New bank
                                </Button>
                            </BankDialog>
                        </div>

                        {banks.length > 0 && (
                            <div className="rounded-lg border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Country</TableHead>
                                            <TableHead className="hidden md:table-cell">
                                                BIC
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Accounts
                                            </TableHead>
                                            <TableHead className="w-24" />
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {banks.map((bank) => (
                                            <TableRow key={bank.id}>
                                                <TableCell className="font-medium">
                                                    {bank.name}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {bank.country ?? '—'}
                                                </TableCell>
                                                <TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">
                                                    {bank.bic ?? '—'}
                                                </TableCell>
                                                <TableCell className="text-right tabular-nums">
                                                    {bank.accounts_count}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex justify-end gap-1">
                                                        <BankDialog bank={bank}>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                aria-label={`Edit ${bank.name}`}
                                                            >
                                                                <Pencil />
                                                            </Button>
                                                        </BankDialog>

                                                        <ConfirmDeleteDialog
                                                            title={`Delete ${bank.name}?`}
                                                            description={
                                                                bank.accounts_count >
                                                                0
                                                                    ? 'This bank still has accounts, so it cannot be deleted.'
                                                                    : 'This cannot be undone.'
                                                            }
                                                            action={BankController.destroy.form(
                                                                bank,
                                                            )}
                                                        >
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                aria-label={`Delete ${bank.name}`}
                                                                disabled={
                                                                    bank.accounts_count >
                                                                    0
                                                                }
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
                        )}
                    </section>
                )}
            </div>
        </>
    );
}

Accounts.layout = {
    breadcrumbs: [
        {
            title: 'Accounts',
            href: index(),
        },
    ],
};
