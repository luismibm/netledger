import { Form } from '@inertiajs/react';
import { CategoryField } from '@/components/category-field';
import { useState } from 'react';
import type { ReactNode } from 'react';
import RecurrenceController from '@/actions/App/Http/Controllers/RecurrenceController';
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
import { today } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
    AccountOption,
    Cadence,
    Recurrence,
    RecurrenceKind,
    Category,
} from '@/types';

export const KIND_LABELS: Record<RecurrenceKind, string> = {
    income: 'Income',
    subscription: 'Subscription',
    bill: 'Bill',
    transfer: 'Transfer',
};

export const CADENCE_LABELS: Record<Cadence, string> = {
    weekly: 'Every week',
    monthly: 'Every month',
    quarterly: 'Every 3 months',
    yearly: 'Every year',
};

/**
 * Plan money that moves again and again. Its due dates then show up in the
 * month before they happen, ready to be registered with one click.
 */
export default function RecurrenceDialog({
    recurrence,
    accounts,
    defaultAccountId,
    defaultKind = 'subscription',
    categories = [],
    children,
}: {
    categories?: Category[];
    recurrence?: Recurrence;
    accounts: AccountOption[];
    defaultAccountId?: string | null;
    defaultKind?: RecurrenceKind;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [kind, setKind] = useState<RecurrenceKind>(
        recurrence?.kind ?? defaultKind,
    );

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogTitle>
                    {recurrence
                        ? `Edit ${recurrence.description}`
                        : 'New recurring item'}
                </DialogTitle>
                <DialogDescription>
                    A salary, a subscription or a bill. Each due date counts in
                    its month from day one, so the month is measured against
                    what is expected.
                </DialogDescription>

                <Form
                    {...(recurrence
                        ? RecurrenceController.update.form(recurrence)
                        : RecurrenceController.store.form())}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-5"
                >
                    {({ processing, errors }) => (
                        <>
                            <input type="hidden" name="kind" value={kind} />
                            <div className="grid grid-cols-4 gap-1 rounded-md bg-muted p-1">
                                {(
                                    Object.keys(KIND_LABELS) as RecurrenceKind[]
                                ).map((k) => (
                                    <button
                                        key={k}
                                        type="button"
                                        onClick={() => setKind(k)}
                                        className={cn(
                                            'rounded-sm py-1.5 text-[13px] font-medium',
                                            k === kind
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {KIND_LABELS[k]}
                                    </button>
                                ))}
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="recurrence-description">
                                    Description
                                </Label>
                                <Input
                                    id="recurrence-description"
                                    name="description"
                                    defaultValue={recurrence?.description}
                                    placeholder={
                                        kind === 'income' ? 'Salary' : 'Spotify'
                                    }
                                    required
                                />
                                <InputError message={errors.description} />
                            </div>

                            {kind !== 'transfer' && (
                                <CategoryField
                                    categories={categories}
                                    defaultValue={recurrence?.category?.name}
                                    error={errors.category}
                                />
                            )}

                            <div className="grid grid-cols-2 gap-3">
                                <div className="grid gap-2">
                                    <Label htmlFor="recurrence-amount">
                                        Amount
                                    </Label>
                                    <Input
                                        id="recurrence-amount"
                                        name="amount"
                                        inputMode="decimal"
                                        defaultValue={
                                            recurrence
                                                ? (
                                                      recurrence.amount / 100
                                                  ).toFixed(2)
                                                : ''
                                        }
                                        placeholder="0.00"
                                        className="font-mono"
                                        required
                                    />
                                    <InputError message={errors.amount} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="recurrence-cadence">
                                        Repeats
                                    </Label>
                                    <Select
                                        name="cadence"
                                        defaultValue={
                                            recurrence?.cadence ?? 'monthly'
                                        }
                                    >
                                        <SelectTrigger
                                            id="recurrence-cadence"
                                            className="w-full"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {(
                                                Object.keys(
                                                    CADENCE_LABELS,
                                                ) as Cadence[]
                                            ).map((c) => (
                                                <SelectItem key={c} value={c}>
                                                    {CADENCE_LABELS[c]}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.cadence} />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="recurrence-account">
                                    Account
                                </Label>
                                <Select
                                    name="account_id"
                                    defaultValue={
                                        recurrence?.account_id ??
                                        defaultAccountId ??
                                        accounts[0]?.id
                                    }
                                >
                                    <SelectTrigger
                                        id="recurrence-account"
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

                            {kind === 'transfer' && (
                                <div className="grid gap-2">
                                    <Label htmlFor="recurrence-to-account">
                                        To account
                                    </Label>
                                    <Select
                                        name="to_account_id"
                                        defaultValue={
                                            recurrence?.to_account_id ??
                                            undefined
                                        }
                                    >
                                        <SelectTrigger
                                            id="recurrence-to-account"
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
                                                    {account.bank.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={errors.to_account_id}
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3">
                                <div className="grid gap-2">
                                    <Label htmlFor="recurrence-starts">
                                        First due date
                                    </Label>
                                    <Input
                                        id="recurrence-starts"
                                        name="starts_on"
                                        type="date"
                                        defaultValue={
                                            recurrence?.starts_on ?? today()
                                        }
                                        required
                                    />
                                    <InputError message={errors.starts_on} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="recurrence-ends">
                                        Ends (optional)
                                    </Label>
                                    <Input
                                        id="recurrence-ends"
                                        name="ends_on"
                                        type="date"
                                        defaultValue={recurrence?.ends_on ?? ''}
                                    />
                                    <InputError message={errors.ends_on} />
                                </div>
                            </div>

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
