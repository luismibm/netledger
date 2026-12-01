import { Form } from '@inertiajs/react';
import { CategoryField } from '@/components/category-field';
import { useState } from 'react';
import type { ReactNode } from 'react';
import TransactionController from '@/actions/App/Http/Controllers/TransactionController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { today } from '@/lib/format';
import type { AccountOption, Transaction, Category } from '@/types';

type Kind = 'expense' | 'income' | 'transfer';

type Props = {
    children: ReactNode;
    categories?: Category[];
} & (
    | {
          accounts: AccountOption[];
          defaultAccountId?: string | null;
          transaction?: undefined;
      }
    | {
          accounts?: undefined;
          defaultAccountId?: undefined;
          transaction: Transaction;
      }
);

export default function TransactionDialog({
    accounts,
    defaultAccountId,
    transaction,
    categories = [],
    children,
}: Props) {
    const initialKind: Kind = transaction?.transfer_id
        ? 'transfer'
        : transaction && transaction.amount > 0
          ? 'income'
          : 'expense';

    const [open, setOpen] = useState(false);
    const [kind, setKind] = useState<Kind>(initialKind);

    // The dialog outlives its content, so reset the toggle every time it opens.
    const handleOpenChange = (next: boolean) => {
        setOpen(next);

        if (next) {
            setKind(initialKind);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogTitle>
                    {transaction ? 'Edit transaction' : 'New transaction'}
                </DialogTitle>
                <DialogDescription>
                    {transaction
                        ? 'The account cannot be changed. Delete the transaction and register it again to move it.'
                        : 'Register money going in or out of one of your accounts.'}
                </DialogDescription>

                <Form
                    {...(transaction
                        ? TransactionController.update.form(transaction)
                        : TransactionController.store.form())}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label>Type</Label>
                                <input type="hidden" name="kind" value={kind} />
                                <ToggleGroup
                                    type="single"
                                    variant="outline"
                                    value={kind}
                                    onValueChange={(value) =>
                                        value && setKind(value as Kind)
                                    }
                                    className="w-full"
                                >
                                    <ToggleGroupItem
                                        value="expense"
                                        className="flex-1"
                                        disabled={Boolean(
                                            transaction?.transfer_id,
                                        )}
                                    >
                                        Expense
                                    </ToggleGroupItem>
                                    <ToggleGroupItem
                                        value="income"
                                        className="flex-1"
                                        disabled={Boolean(
                                            transaction?.transfer_id,
                                        )}
                                    >
                                        Income
                                    </ToggleGroupItem>
                                    <ToggleGroupItem
                                        value="transfer"
                                        className="flex-1"
                                        disabled={Boolean(
                                            transaction &&
                                            !transaction.transfer_id,
                                        )}
                                    >
                                        Transfer
                                    </ToggleGroupItem>
                                </ToggleGroup>
                                <InputError message={errors.kind} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="transaction-account">
                                    Account
                                </Label>
                                {transaction ? (
                                    <Input
                                        id="transaction-account"
                                        value={transaction.account.name}
                                        disabled
                                    />
                                ) : (
                                    <Select
                                        name="account_id"
                                        defaultValue={
                                            accounts.find(
                                                (account) =>
                                                    account.id ===
                                                    defaultAccountId,
                                            )?.id ??
                                            (accounts.length === 1
                                                ? accounts[0].id
                                                : undefined)
                                        }
                                        required
                                    >
                                        <SelectTrigger
                                            id="transaction-account"
                                            className="w-full"
                                        >
                                            <SelectValue placeholder="Select an account" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {accounts.map((account) => (
                                                <SelectItem
                                                    key={account.id}
                                                    value={account.id}
                                                >
                                                    {account.name} ·{' '}
                                                    {account.bank.name} (
                                                    {account.currency})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                                <InputError message={errors.account_id} />
                            </div>

                            {kind === 'transfer' && !transaction && (
                                <div className="grid gap-2">
                                    <Label htmlFor="transaction-to-account">
                                        To account
                                    </Label>
                                    <Select name="to_account_id" required>
                                        <SelectTrigger
                                            id="transaction-to-account"
                                            className="w-full"
                                        >
                                            <SelectValue placeholder="Where the money goes" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {accounts.map((account) => (
                                                <SelectItem
                                                    key={account.id}
                                                    value={account.id}
                                                >
                                                    {account.name} ·{' '}
                                                    {account.bank.name} (
                                                    {account.currency})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={errors.to_account_id}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Moves money between your own accounts:
                                        both balances change, the month's totals
                                        do not.
                                    </p>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="transaction-amount">
                                        Amount
                                    </Label>
                                    <Input
                                        id="transaction-amount"
                                        name="amount"
                                        type="number"
                                        inputMode="decimal"
                                        step="0.01"
                                        min="0.01"
                                        defaultValue={
                                            transaction
                                                ? (
                                                      Math.abs(
                                                          transaction.amount,
                                                      ) / 100
                                                  ).toFixed(2)
                                                : undefined
                                        }
                                        required
                                        placeholder="0.00"
                                    />
                                    <InputError message={errors.amount} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="transaction-date">
                                        Date
                                    </Label>
                                    <Input
                                        id="transaction-date"
                                        name="date"
                                        type="date"
                                        defaultValue={
                                            transaction?.date ?? today()
                                        }
                                        required
                                    />
                                    <InputError message={errors.date} />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="transaction-description">
                                    Description
                                </Label>
                                <Input
                                    id="transaction-description"
                                    name="description"
                                    defaultValue={transaction?.description}
                                    required
                                    placeholder="Weekly groceries"
                                />
                                <InputError message={errors.description} />
                            </div>

                            {kind !== 'transfer' && (
                                <CategoryField
                                    categories={categories}
                                    defaultValue={transaction?.category?.name}
                                    error={errors.category}
                                />
                            )}

                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Cancel
                                    </Button>
                                </DialogClose>

                                <Button disabled={processing}>
                                    {transaction ? 'Save' : 'Register'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
