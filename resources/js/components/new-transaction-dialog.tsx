import { Form } from '@inertiajs/react';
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
import type { AccountOption } from '@/types';

type Kind = 'expense' | 'income';

export default function NewTransactionDialog({
    accounts,
    children,
}: {
    accounts: AccountOption[];
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [kind, setKind] = useState<Kind>('expense');

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogTitle>New transaction</DialogTitle>
                <DialogDescription>
                    Register money going in or out of one of your accounts.
                </DialogDescription>

                <Form
                    {...TransactionController.store.form()}
                    options={{ preserveScroll: true }}
                    onSuccess={() => {
                        setOpen(false);
                        setKind('expense');
                    }}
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
                                    >
                                        Expense
                                    </ToggleGroupItem>
                                    <ToggleGroupItem
                                        value="income"
                                        className="flex-1"
                                    >
                                        Income
                                    </ToggleGroupItem>
                                </ToggleGroup>
                                <InputError message={errors.kind} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="transaction-account">
                                    Account
                                </Label>
                                <Select
                                    name="account_id"
                                    defaultValue={
                                        accounts.length === 1
                                            ? accounts[0].id
                                            : undefined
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
                                <InputError message={errors.account_id} />
                            </div>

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
                                        defaultValue={today()}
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
                                    required
                                    placeholder="Weekly groceries"
                                />
                                <InputError message={errors.description} />
                            </div>

                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Cancel
                                    </Button>
                                </DialogClose>

                                <Button disabled={processing}>Register</Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
