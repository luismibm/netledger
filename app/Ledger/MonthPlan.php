<?php

namespace App\Ledger;

use App\Models\Recurrence;
use App\Models\Transaction;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

/**
 * A month of a user's money as planned and as it happened: every due date of their
 * recurrences, every transaction, and per currency what the month should end at.
 *
 * Paid due dates count for what was really paid, unpaid ones for what is expected, and
 * money nobody planned for counts as it happened. That is what lets the month be measured
 * against expected income from its first day.
 */
final class MonthPlan
{
    /**
     * @param  Collection<int, Occurrence>  $occurrences
     * @param  Collection<int, Transaction>  $transactions
     */
    private function __construct(
        public readonly CarbonImmutable $month,
        public readonly CarbonImmutable $today,
        public readonly Collection $occurrences,
        public readonly Collection $transactions,
    ) {}

    public static function for(User $user, CarbonImmutable $month, CarbonImmutable $today): self
    {
        $from = $month->startOfMonth();
        $to = $month->endOfMonth()->startOfDay();

        $recurrences = $user->recurrences()->with('account:id,name,currency')->get();

        $fulfilled = $user->transactions()
            ->whereNotNull('recurrence_id')
            ->whereBetween('due_on', [$from->toDateString(), $to->toDateString()])
            ->get()
            ->keyBy(fn (Transaction $transaction) => $transaction->recurrence_id.'|'.$transaction->due_on?->toDateString());

        $occurrences = $recurrences
            ->flatMap(fn (Recurrence $recurrence) => array_map(
                fn (CarbonImmutable $date) => new Occurrence($recurrence, $date, $fulfilled->get($recurrence->id.'|'.$date->toDateString()), $recurrence->isSkipped($date)),
                $recurrence->dueDatesBetween($from, $to),
            ))
            ->sortBy(fn (Occurrence $occurrence) => $occurrence->dueOn->toDateString().$occurrence->recurrence->description)
            ->values();

        $transactions = $user->transactions()
            ->with(['account:id,name,currency', 'category:id,name,color'])
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->latest('date')
            ->latest()
            ->get();

        return new self($from, $today, $occurrences, $transactions);
    }

    /**
     * Per currency: income expected and received, commitments, spending and where the month
     * is heading. All in signed-free minor units except `projected`.
     *
     * @return list<array{currency: string, income_expected: int, income_received: int, commitments: int, commitments_paid: int, spent: int, projected: int}>
     */
    public function summary(): array
    {
        $currencies = $this->transactions->pluck('account.currency')
            ->merge($this->occurrences->map(fn (Occurrence $o) => $o->recurrence->account->currency))
            ->unique()
            ->sort()
            ->values();

        return array_values($currencies->map(function (string $currency) {
            // Transfers between the user's own accounts move balances, not the month's totals.
            $occurrences = $this->occurrences->filter(fn (Occurrence $o) => $o->recurrence->account->currency === $currency && ! $o->recurrence->kind->isTransfer());
            $transactions = $this->transactions->filter(fn (Transaction $t) => $t->account->currency === $currency && ! $t->isTransfer());

            $income = $occurrences->filter(fn (Occurrence $o) => $o->recurrence->kind->isIncome());
            $commitments = $occurrences->reject(fn (Occurrence $o) => $o->recurrence->kind->isIncome());
            $unpaid = fn (Occurrence $o) => $o->transaction === null;

            $unplannedIncome = $transactions->filter(fn (Transaction $t) => $t->amount > 0 && $t->recurrence_id === null)->sum('amount');
            $incomeExpected = (int) $income->sum(fn (Occurrence $o) => $o->amount()) + (int) $unplannedIncome;
            $spent = (int) -$transactions->filter(fn (Transaction $t) => $t->amount < 0)->sum('amount');
            $commitmentsPending = (int) -$commitments->filter($unpaid)->sum(fn (Occurrence $o) => $o->amount());

            return [
                'currency' => $currency,
                'income_expected' => $incomeExpected,
                'income_received' => (int) $transactions->filter(fn (Transaction $t) => $t->amount > 0)->sum('amount'),
                'commitments' => (int) -$commitments->sum(fn (Occurrence $o) => $o->amount()),
                'commitments_paid' => (int) -$commitments->reject($unpaid)->sum(fn (Occurrence $o) => $o->amount()),
                'spent' => $spent,
                // Where the month ends if every plan comes true: expected income minus what was
                // already spent and the commitments still to come.
                'projected' => $incomeExpected - $spent - $commitmentsPending,
            ];
        })->all());
    }

    /**
     * Spending per currency and category, largest first: the month's "where did it go".
     * Transfers are not spending; uncategorised spending has no category id.
     *
     * @return list<array{currency: string, category_id: string|null, name: string|null, color: string|null, spent: int}>
     */
    public function spendingByCategory(): array
    {
        return array_values($this->transactions
            ->filter(fn (Transaction $t) => $t->amount < 0 && ! $t->isTransfer())
            ->groupBy(fn (Transaction $t) => $t->account->currency.'|'.$t->category_id)
            ->map(function (Collection $group) {
                $first = $group->first();

                return [
                    'currency' => $first->account->currency,
                    'category_id' => $first->category_id,
                    'name' => $first->category?->name,
                    'color' => $first->category?->color,
                    'spent' => (int) -$group->sum('amount'),
                ];
            })
            ->sortByDesc('spent')
            ->all());
    }
}
