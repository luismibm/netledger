import { Form } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import InvestmentController from '@/actions/App/Http/Controllers/InvestmentController';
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
import type { AccountOption } from '@/types';

export default function ImportPositionsDialog({
    accounts,
    defaultAccountId,
    children,
}: {
    accounts: AccountOption[];
    defaultAccountId?: string;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogTitle>Import positions</DialogTitle>
                <DialogDescription>
                    In Indexa Capital, export your positions as CSV
                    (Posiciones_…_YYYY-MM-DD.csv). The import replaces what the
                    account held before.
                </DialogDescription>

                <Form
                    {...InvestmentController.import.form()}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="import-account">Account</Label>
                                <Select
                                    name="account_id"
                                    defaultValue={defaultAccountId}
                                    required
                                >
                                    <SelectTrigger
                                        id="import-account"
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
                                                {account.bank.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.account_id} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="import-file">CSV file</Label>
                                <Input
                                    id="import-file"
                                    name="file"
                                    type="file"
                                    accept=".csv,text/csv"
                                    required
                                />
                                <InputError message={errors.file} />
                            </div>

                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Cancel
                                    </Button>
                                </DialogClose>

                                <Button disabled={processing}>Import</Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
