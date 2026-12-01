<?php

namespace App\Ledger;

use App\Enums\OccurrenceStatus;
use App\Models\Recurrence;
use App\Models\Transaction;
use Carbon\CarbonImmutable;

/**
 * One due date of a recurrence: computed from the plan, never stored. A transaction that
 * points at the recurrence and this date fulfils it.
 */
final readonly class Occurrence
{
    public function __construct(
        public Recurrence $recurrence,
        public CarbonImmutable $dueOn,
        public ?Transaction $transaction,
        public bool $skipped = false,
    ) {}

    public function status(CarbonImmutable $today): OccurrenceStatus
    {
        return match (true) {
            $this->transaction !== null => OccurrenceStatus::Paid,
            $this->skipped => OccurrenceStatus::Skipped,
            $this->dueOn->lt($today) => OccurrenceStatus::Overdue,
            $this->dueOn->eq($today) => OccurrenceStatus::Due,
            default => OccurrenceStatus::Upcoming,
        };
    }

    /** What it counts for: the real amount once paid, nothing if skipped, the expected one until then. */
    public function amount(): int
    {
        return match (true) {
            $this->transaction !== null => $this->transaction->amount,
            $this->skipped => 0,
            default => $this->recurrence->expected(),
        };
    }

    /** @return array<string, mixed> */
    public function toArray(CarbonImmutable $today): array
    {
        return [
            'recurrence_id' => $this->recurrence->id,
            'kind' => $this->recurrence->kind->value,
            'description' => $this->recurrence->description,
            'account' => $this->recurrence->account->only(['id', 'name', 'currency']),
            'due_on' => $this->dueOn->toDateString(),
            'expected' => $this->recurrence->expected(),
            'amount' => $this->amount(),
            'status' => $this->status($today)->value,
            'transaction_id' => $this->transaction?->id,
        ];
    }
}
