import { Form } from '@inertiajs/react';
import { Check, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import RecurrenceController from '@/actions/App/Http/Controllers/RecurrenceController';
import type { RouteFormDefinition } from '@/wayfinder';
import ConfirmDeleteDialog from '@/components/confirm-delete-dialog';
import { Amount } from '@/components/ledger/amount';
import RecurrenceDialog, {
    CADENCE_LABELS,
} from '@/components/recurrence-dialog';
import { formatAmount, formatShortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
    AccountOption,
    Category,
    Occurrence,
    Recurrence,
    RecurrenceKind,
} from '@/types';

const GROUP_LABELS: Record<RecurrenceKind, string> = {
    income: 'Income',
    subscription: 'Subscriptions',
    bill: 'Bills',
    transfer: 'Transfers',
};

const STATUS: Record<Occurrence['status'], { dot: string; label: string }> = {
    paid: { dot: 'bg-positive', label: 'Paid' },
    due: { dot: 'bg-copper', label: 'Due today' },
    overdue: { dot: 'bg-negative', label: 'Overdue' },
    upcoming: { dot: 'bg-muted-foreground/40', label: 'Upcoming' },
    skipped: {
        dot: 'border border-muted-foreground/50',
        label: 'Skipped this time',
    },
};

/**
 * The month's plan: every due date with its state and a one-click way to turn
 * it into a transaction, then the recurring items themselves.
 */
export function PlanPanel({
    categories,
    occurrences,
    recurrences,
    accounts,
    defaultAccountId,
}: {
    categories: Category[];
    occurrences: Occurrence[];
    recurrences: Recurrence[];
    accounts: AccountOption[];
    defaultAccountId: string | null;
}) {
    return (
        <div className="flex flex-col gap-3">
            <section className="overflow-hidden rounded-md bg-card">
                <header className="flex h-[38px] items-center justify-between px-2.5">
                    <h2 className="text-[13px] font-semibold">
                        This month's plan
                    </h2>
                    <span className="font-mono text-[11px] text-muted-foreground">
                        {
                            occurrences.filter(
                                (o) =>
                                    o.status === 'paid' ||
                                    o.status === 'skipped',
                            ).length
                        }{' '}
                        of {occurrences.length} done
                    </span>
                </header>
                {occurrences.length === 0 ? (
                    <p className="px-2.5 pb-3 text-[13px] text-muted-foreground">
                        Nothing planned this month.
                    </p>
                ) : (
                    <ul className="text-[13px]">
                        {occurrences.map((occurrence) => (
                            <OccurrenceRow
                                key={`${occurrence.recurrence_id}-${occurrence.due_on}`}
                                occurrence={occurrence}
                            />
                        ))}
                    </ul>
                )}
            </section>

            <section className="overflow-hidden rounded-md bg-card">
                <header className="flex h-[38px] items-center justify-between px-2.5">
                    <h2 className="text-[13px] font-semibold">Recurring</h2>
                    <RecurrenceDialog
                        categories={categories}
                        accounts={accounts}
                        defaultAccountId={defaultAccountId}
                    >
                        <button
                            type="button"
                            disabled={accounts.length === 0}
                            className="flex items-center gap-1 rounded-sm bg-muted px-2 py-0.5 text-xs font-medium hover:bg-secondary"
                        >
                            <Plus className="size-3" /> Add
                        </button>
                    </RecurrenceDialog>
                </header>
                {(
                    [
                        'income',
                        'subscription',
                        'bill',
                        'transfer',
                    ] as RecurrenceKind[]
                ).map((kind) => (
                    <RecurrenceGroup
                        categories={categories}
                        key={kind}
                        kind={kind}
                        recurrences={recurrences.filter((r) => r.kind === kind)}
                        accounts={accounts}
                    />
                ))}
                {recurrences.length === 0 && (
                    <p className="px-2.5 pb-3 text-[13px] text-muted-foreground">
                        Add your salary and subscriptions to see each month
                        against what you expect.
                    </p>
                )}
            </section>
        </div>
    );
}

function OccurrenceRow({ occurrence }: { occurrence: Occurrence }) {
    const status = STATUS[occurrence.status];
    const paid = occurrence.status === 'paid';
    const skipped = occurrence.status === 'skipped';
    const pending = !paid && !skipped;
    const differs = paid && occurrence.amount !== occurrence.expected;
    const id = occurrence.recurrence_id;

    return (
        <li className="flex h-9 items-center gap-2.5 border-t border-grid px-2.5">
            <span
                aria-label={status.label}
                title={status.label}
                className={cn('size-2 shrink-0 rounded-full', status.dot)}
            />
            <span className="w-12 shrink-0 font-mono text-xs text-muted-foreground">
                {formatShortDate(occurrence.due_on)}
            </span>
            <span
                className={cn(
                    'min-w-0 flex-1 truncate',
                    !pending && 'text-muted-foreground',
                    skipped && 'line-through decoration-muted-foreground/60',
                )}
            >
                {occurrence.description}
            </span>
            <span
                className="w-[84px] shrink-0 text-right"
                title={
                    differs
                        ? `Planned ${formatAmount(occurrence.expected, { signed: true })}`
                        : skipped
                          ? 'Skipped this time: it does not count'
                          : undefined
                }
            >
                <Amount
                    cents={skipped ? occurrence.expected : occurrence.amount}
                    className={cn(
                        'text-xs',
                        pending && 'opacity-60',
                        skipped &&
                            'text-muted-foreground line-through opacity-60',
                    )}
                />
            </span>
            <span className="flex w-[56px] shrink-0 justify-end gap-1">
                {paid && (
                    <Check
                        className="size-3.5 text-positive"
                        aria-label="Paid"
                    />
                )}
                {skipped && (
                    <IconAction
                        form={RecurrenceController.restore.form(id)}
                        dueOn={occurrence.due_on}
                        label={`Restore ${occurrence.description}`}
                        className="text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                        <RotateCcw className="size-3.5" />
                    </IconAction>
                )}
                {pending && (
                    <>
                        <IconAction
                            form={RecurrenceController.skip.form(id)}
                            dueOn={occurrence.due_on}
                            label={`Skip ${occurrence.description} this time`}
                            className="text-negative hover:bg-muted"
                        >
                            <X className="size-3.5" />
                        </IconAction>
                        <IconAction
                            form={RecurrenceController.confirm.form(id)}
                            dueOn={occurrence.due_on}
                            label={`Pay ${occurrence.description}`}
                            className={
                                occurrence.status === 'upcoming'
                                    ? 'bg-muted text-foreground hover:bg-secondary'
                                    : 'bg-primary text-primary-foreground hover:bg-primary/90'
                            }
                        >
                            <Plus className="size-3.5" />
                        </IconAction>
                    </>
                )}
            </span>
        </li>
    );
}

/** A one-click action on a due date: pay, skip or restore it. */
function IconAction({
    form,
    dueOn,
    label,
    className,
    children,
}: {
    form: RouteFormDefinition<'post'>;
    dueOn: string;
    label: string;
    className: string;
    children: ReactNode;
}) {
    return (
        <Form {...form} options={{ preserveScroll: true }}>
            {({ processing }) => (
                <>
                    <input type="hidden" name="due_on" value={dueOn} />
                    <button
                        disabled={processing}
                        aria-label={label}
                        title={label}
                        className={cn(
                            'flex size-6 items-center justify-center rounded-sm disabled:opacity-50',
                            className,
                        )}
                    >
                        {children}
                    </button>
                </>
            )}
        </Form>
    );
}

function RecurrenceGroup({
    categories,
    kind,
    recurrences,
    accounts,
}: {
    categories: Category[];
    kind: RecurrenceKind;
    recurrences: Recurrence[];
    accounts: AccountOption[];
}) {
    if (recurrences.length === 0) {
        return null;
    }

    const perMonth = recurrences.reduce((sum, r) => sum + r.per_month, 0);

    return (
        <div>
            <div className="flex h-7 items-center justify-between bg-muted/60 px-2.5 font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
                <span>{GROUP_LABELS[kind]}</span>
                <span className="tracking-normal normal-case">
                    {formatAmount(perMonth)}/mo · {formatAmount(perMonth * 12)}
                    /yr
                </span>
            </div>
            <ul className="text-[13px]">
                {recurrences.map((recurrence) => (
                    <li
                        key={recurrence.id}
                        className="group flex h-8 items-center gap-2 border-t border-grid px-2.5 first:border-t-0"
                    >
                        <RecurrenceDialog
                            categories={categories}
                            recurrence={recurrence}
                            accounts={accounts}
                        >
                            <button
                                type="button"
                                className="min-w-0 flex-1 truncate text-left hover:underline"
                            >
                                {recurrence.description}
                                <span className="ml-1.5 text-xs text-muted-foreground">
                                    {CADENCE_LABELS[
                                        recurrence.cadence
                                    ].toLowerCase()}
                                </span>
                            </button>
                        </RecurrenceDialog>
                        <Amount
                            cents={
                                kind === 'income'
                                    ? recurrence.amount
                                    : -recurrence.amount
                            }
                            kind={kind === 'transfer' ? 'transfer' : 'movement'}
                            className="text-xs"
                        />
                        <ConfirmDeleteDialog
                            title={`Stop planning ${recurrence.description}?`}
                            description="Transactions it already produced stay as they are."
                            action={RecurrenceController.destroy.form(
                                recurrence,
                            )}
                        >
                            <button
                                type="button"
                                aria-label={`Delete ${recurrence.description}`}
                                className="text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-negative focus:opacity-100"
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </ConfirmDeleteDialog>
                    </li>
                ))}
            </ul>
        </div>
    );
}
