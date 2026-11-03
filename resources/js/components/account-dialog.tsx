import { Form } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import AccountController from '@/actions/App/Http/Controllers/AccountController';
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
import { Switch } from '@/components/ui/switch';
import type { Account, Bank } from '@/types';

const currencies = ['EUR', 'USD', 'GBP'];

export default function AccountDialog({
    account,
    banks,
    isDefault = false,
    children,
}: {
    account?: Account;
    banks: Bank[];
    isDefault?: boolean;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogTitle>
                    {account ? 'Edit account' : 'New account'}
                </DialogTitle>
                <DialogDescription>
                    {account
                        ? 'The currency cannot be changed once the account exists.'
                        : 'Pick the bank it belongs to and the currency it is held in.'}
                </DialogDescription>

                <Form
                    {...(account
                        ? AccountController.update.form(account)
                        : AccountController.store.form())}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="account-name">Name</Label>
                                <Input
                                    id="account-name"
                                    name="name"
                                    defaultValue={account?.name}
                                    required
                                    placeholder="Payroll"
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="account-bank">Bank</Label>
                                <Select
                                    name="bank_id"
                                    defaultValue={account?.bank_id}
                                    required
                                >
                                    <SelectTrigger
                                        id="account-bank"
                                        className="w-full"
                                    >
                                        <SelectValue placeholder="Select a bank" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {banks.map((bank) => (
                                            <SelectItem
                                                key={bank.id}
                                                value={bank.id}
                                            >
                                                {bank.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.bank_id} />
                            </div>

                            {!account && (
                                <div className="grid gap-2">
                                    <Label htmlFor="account-currency">
                                        Currency
                                    </Label>
                                    <Select
                                        name="currency"
                                        defaultValue="EUR"
                                        required
                                    >
                                        <SelectTrigger
                                            id="account-currency"
                                            className="w-full"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {currencies.map((currency) => (
                                                <SelectItem
                                                    key={currency}
                                                    value={currency}
                                                >
                                                    {currency}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.currency} />
                                </div>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="account-iban">
                                    IBAN (optional)
                                </Label>
                                <Input
                                    id="account-iban"
                                    name="iban"
                                    defaultValue={account?.iban ?? ''}
                                    maxLength={34}
                                    className="uppercase"
                                />
                                <InputError message={errors.iban} />
                            </div>

                            {account && (
                                <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
                                    <Label htmlFor="account-default">
                                        Preselect when registering a transaction
                                    </Label>
                                    <Switch
                                        id="account-default"
                                        name="is_default"
                                        value="1"
                                        defaultChecked={isDefault}
                                    />
                                </div>
                            )}

                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Cancel
                                    </Button>
                                </DialogClose>

                                <Button disabled={processing}>Save</Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
