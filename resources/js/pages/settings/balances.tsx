import { Form, Head, Link } from '@inertiajs/react';
import BalanceController from '@/actions/App/Http/Controllers/Settings/BalanceController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index as accountsIndex } from '@/routes/accounts';
import { edit } from '@/routes/balances';

type BalanceAccount = {
    id: string;
    name: string;
    currency: string;
    opening_balance: number;
    bank: { id: string; name: string };
};

export default function Balances({ accounts }: { accounts: BalanceAccount[] }) {
    return (
        <>
            <Head title="Balance settings" />

            <h1 className="sr-only">Balance settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Opening balances"
                    description="The balance each account had when you started tracking it. Use a negative amount for debt, such as a credit card."
                />

                {accounts.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-8 text-center">
                        <p className="font-medium">You have no accounts yet</p>
                        <Button asChild className="mt-4">
                            <Link href={accountsIndex()}>Go to accounts</Link>
                        </Button>
                    </div>
                ) : (
                    <Form
                        {...BalanceController.update.form()}
                        options={{ preserveScroll: true }}
                        className="space-y-6"
                    >
                        {({ processing, errors }) => (
                            <>
                                {accounts.map((account) => (
                                    <div
                                        key={account.id}
                                        className="grid gap-2"
                                    >
                                        <Label
                                            htmlFor={`balance-${account.id}`}
                                        >
                                            {account.name}
                                            <span className="font-normal text-muted-foreground">
                                                · {account.bank.name} (
                                                {account.currency})
                                            </span>
                                        </Label>

                                        <Input
                                            id={`balance-${account.id}`}
                                            name={`balances[${account.id}]`}
                                            type="number"
                                            inputMode="decimal"
                                            step="0.01"
                                            defaultValue={(
                                                account.opening_balance / 100
                                            ).toFixed(2)}
                                            required
                                        />

                                        <InputError
                                            message={
                                                errors[`balances.${account.id}`]
                                            }
                                        />
                                    </div>
                                ))}

                                <InputError message={errors.balances} />

                                <Button
                                    disabled={processing}
                                    data-test="update-balances-button"
                                >
                                    Save
                                </Button>
                            </>
                        )}
                    </Form>
                )}
            </div>
        </>
    );
}

Balances.layout = {
    breadcrumbs: [
        {
            title: 'Balance settings',
            href: edit(),
        },
    ],
};
