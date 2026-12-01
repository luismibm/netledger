import { Head } from '@inertiajs/react';
import { Upload } from 'lucide-react';
import ImportPositionsDialog from '@/components/import-positions-dialog';
import { Portfolio } from '@/components/investments/portfolio';
import { Button } from '@/components/ui/button';
import { index } from '@/routes/investments';
import type { AccountOption, Investment } from '@/types';

export default function Investments({
    investments,
    accounts,
}: {
    investments: Investment[];
    accounts: AccountOption[];
}) {
    const importButton = (
        <ImportPositionsDialog
            accounts={accounts}
            defaultAccountId={investments[0]?.id}
        >
            <Button size="sm" disabled={accounts.length === 0}>
                <Upload />
                Import positions
            </Button>
        </ImportPositionsDialog>
    );

    return (
        <>
            <Head title="Investments" />

            <div className="flex flex-1 flex-col gap-6 p-3 md:p-4">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h1 className="text-[15px] font-semibold">
                            Investments
                        </h1>
                        <p className="text-[13px] text-muted-foreground">
                            What each portfolio holds, what went in and what it
                            is worth today.
                        </p>
                    </div>
                    {investments.length > 0 && importButton}
                </div>

                {investments.length === 0 ? (
                    <div className="mx-auto max-w-md rounded-md bg-card p-8 text-center">
                        <p className="font-medium">No positions yet</p>
                        <p className="mt-1 mb-4 text-sm text-muted-foreground">
                            Export your positions from Indexa Capital as CSV and
                            import them into the account that holds them. Its
                            balance becomes the market value, and the
                            transactions you register on it count as
                            contributions.
                        </p>
                        {accounts.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Create an account first.
                            </p>
                        ) : (
                            importButton
                        )}
                    </div>
                ) : (
                    investments.map((investment) => (
                        <Portfolio
                            key={investment.id}
                            investment={investment}
                        />
                    ))
                )}
            </div>
        </>
    );
}

Investments.layout = {
    breadcrumbs: [
        {
            title: 'Investments',
            href: index(),
        },
    ],
};
