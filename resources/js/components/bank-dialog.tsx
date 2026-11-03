import { Form } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import BankController from '@/actions/App/Http/Controllers/BankController';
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
import type { Bank } from '@/types';

export default function BankDialog({
    bank,
    children,
}: {
    bank?: Bank;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent>
                <DialogTitle>{bank ? 'Edit bank' : 'New bank'}</DialogTitle>
                <DialogDescription>
                    Banks are shared: every user can pick them when creating an
                    account.
                </DialogDescription>

                <Form
                    {...(bank
                        ? BankController.update.form(bank)
                        : BankController.store.form())}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="bank-name">Name</Label>
                                <Input
                                    id="bank-name"
                                    name="name"
                                    defaultValue={bank?.name}
                                    required
                                    placeholder="CaixaBank"
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="bank-country">
                                        Country
                                    </Label>
                                    <Input
                                        id="bank-country"
                                        name="country"
                                        defaultValue={bank?.country ?? ''}
                                        maxLength={2}
                                        placeholder="ES"
                                        className="uppercase"
                                    />
                                    <InputError message={errors.country} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="bank-bic">BIC</Label>
                                    <Input
                                        id="bank-bic"
                                        name="bic"
                                        defaultValue={bank?.bic ?? ''}
                                        maxLength={11}
                                        placeholder="CAIXESBBXXX"
                                        className="uppercase"
                                    />
                                    <InputError message={errors.bic} />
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
