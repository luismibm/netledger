import { Head, Link } from '@inertiajs/react';
import { AllocationPanel } from '@/components/dashboard/allocation-panel';
import { FlowChart } from '@/components/dashboard/flow-chart';
import { KpiStrip } from '@/components/dashboard/kpi-strip';
import { LedgerTable } from '@/components/dashboard/ledger-table';
import { Button } from '@/components/ui/button';
import { allocateByBank } from '@/lib/allocation';
import { dashboard } from '@/routes';
import { index as accountsIndex } from '@/routes/accounts';
import type { Account, DashboardSummary, LedgerEntry } from '@/types';

export default function Dashboard({
    summary,
    accounts,
    recent,
    transactionsCount,
}: {
    summary: DashboardSummary[];
    accounts: Account[];
    recent: LedgerEntry[];
    transactionsCount: number;
}) {
    if (accounts.length === 0) {
        return (
            <>
                <Head title="Dashboard" />

                <div className="flex flex-1 items-center justify-center p-4">
                    <div className="max-w-sm rounded-md border border-dashed p-8 text-center">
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

    const multiCurrency = summary.length > 1;

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-1 flex-col gap-3 p-3 md:p-4">
                {summary.map((currency) => (
                    <KpiStrip
                        key={currency.currency}
                        summary={currency}
                        showCurrency={multiCurrency}
                        accountsCount={
                            accounts.filter(
                                (a) => a.currency === currency.currency,
                            ).length
                        }
                    />
                ))}

                <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_440px]">
                    <LedgerTable
                        entries={recent}
                        totalCount={transactionsCount}
                    />

                    <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-1">
                        {summary.map((currency) => (
                            <AllocationPanel
                                key={currency.currency}
                                allocation={allocateByBank(
                                    accounts,
                                    currency.currency,
                                )}
                                showCurrency={multiCurrency}
                            />
                        ))}
                        {summary.map((currency) => (
                            <FlowChart
                                key={currency.currency}
                                summary={currency}
                                showCurrency={multiCurrency}
                            />
                        ))}
                    </div>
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
