<?php

namespace App\Http\Controllers;

use App\Enums\Cadence;
use App\Enums\RecurrenceKind;
use App\Ledger\Transfer;
use App\Models\Category;
use App\Models\Recurrence;
use App\Models\Transaction;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class RecurrenceController extends Controller
{
    /**
     * Plan money that moves again and again: a salary, a subscription, a bill.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        $user->recurrences()->create($this->validated($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Recurring item saved.')]);

        return back();
    }

    public function update(Request $request, Recurrence $recurrence): RedirectResponse
    {
        Gate::authorize('manage', $recurrence);

        $recurrence->update($this->validated($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Recurring item updated.')]);

        return back();
    }

    /**
     * Stop planning it. Transactions it produced stay, just no longer linked.
     */
    public function destroy(Request $request, Recurrence $recurrence): RedirectResponse
    {
        Gate::authorize('manage', $recurrence);

        $recurrence->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Recurring item deleted.')]);

        return back();
    }

    /**
     * Turn one due date into a real transaction, with the amount really paid.
     */
    public function confirm(Request $request, Recurrence $recurrence): RedirectResponse
    {
        Gate::authorize('manage', $recurrence);

        $validated = $request->validate([
            'due_on' => ['required', 'date_format:Y-m-d'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'amount' => ['nullable', 'numeric', 'gt:0', 'decimal:0,2', 'max:9999999999'],
        ]);

        $dueOn = CarbonImmutable::parse($validated['due_on']);

        if ($recurrence->dueDatesBetween($dueOn, $dueOn) === []) {
            throw ValidationException::withMessages(['due_on' => __('That is not one of its due dates.')]);
        }

        if ($recurrence->transactions()->whereDate('due_on', $dueOn)->exists()) {
            throw ValidationException::withMessages(['due_on' => __('That due date is already paid.')]);
        }

        $amount = isset($validated['amount']) ? Money::cents($validated['amount']) : $recurrence->amount;

        if ($recurrence->kind->isTransfer() && $recurrence->toAccount !== null) {
            Transfer::record($recurrence->account, $recurrence->toAccount, $amount, $validated['date'] ?? $dueOn->toDateString(), $recurrence->description, $recurrence, $dueOn->toDateString());
        } else {
            Transaction::create([
                'user_id' => $recurrence->user_id,
                'account_id' => $recurrence->account_id,
                'recurrence_id' => $recurrence->id,
                'category_id' => $recurrence->category_id,
                'due_on' => $dueOn->toDateString(),
                'date' => $validated['date'] ?? $dueOn->toDateString(),
                'amount' => $recurrence->kind->signed($amount),
                'description' => $recurrence->description,
            ]);
        }

        if ($recurrence->isSkipped($dueOn)) {
            $recurrence->skip($dueOn, false);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction registered.')]);

        return back();
    }

    /**
     * Set one due date aside: it is not going to be paid this time and stops counting.
     */
    public function skip(Request $request, Recurrence $recurrence): RedirectResponse
    {
        $dueOn = $this->dueDate($request, $recurrence);

        if ($recurrence->transactions()->whereDate('due_on', $dueOn)->exists()) {
            throw ValidationException::withMessages(['due_on' => __('That due date is already paid.')]);
        }

        $recurrence->skip($dueOn);

        return back();
    }

    /**
     * Bring a skipped due date back into the plan.
     */
    public function restore(Request $request, Recurrence $recurrence): RedirectResponse
    {
        $recurrence->skip($this->dueDate($request, $recurrence), false);

        return back();
    }

    /**
     * The due date the request names, checked to belong to the user's recurrence.
     */
    private function dueDate(Request $request, Recurrence $recurrence): CarbonImmutable
    {
        Gate::authorize('manage', $recurrence);

        $dueOn = CarbonImmutable::parse($request->validate(['due_on' => ['required', 'date_format:Y-m-d']])['due_on']);

        if ($recurrence->dueDatesBetween($dueOn, $dueOn) === []) {
            throw ValidationException::withMessages(['due_on' => __('That is not one of its due dates.')]);
        }

        return $dueOn;
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $validated = $request->validate([
            'account_id' => ['required', Rule::exists('accounts', 'id')->where('user_id', $request->user()->id)],
            'to_account_id' => ['required_if:kind,transfer', 'nullable', 'different:account_id', Rule::exists('accounts', 'id')->where('user_id', $request->user()->id)],
            'kind' => ['required', Rule::enum(RecurrenceKind::class)],
            'description' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'gt:0', 'decimal:0,2', 'max:9999999999'],
            'cadence' => ['required', Rule::enum(Cadence::class)],
            'starts_on' => ['required', 'date_format:Y-m-d'],
            'ends_on' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:starts_on'],
            'category' => ['nullable', 'string', 'max:64'],
        ]);

        return [
            ...Arr::except($validated, 'category'),
            'amount' => Money::cents($validated['amount']),
            'category_id' => $validated['kind'] === RecurrenceKind::Transfer->value ? null : Category::named($request->user(), $validated['category'] ?? null)?->id,
            'to_account_id' => $validated['kind'] === RecurrenceKind::Transfer->value ? $validated['to_account_id'] : null,
        ];
    }
}
