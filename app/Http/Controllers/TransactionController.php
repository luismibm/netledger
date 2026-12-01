<?php

namespace App\Http\Controllers;

use App\Ledger\MonthPlan;
use App\Ledger\Occurrence;
use App\Ledger\Transfer;
use App\Models\Category;
use App\Models\Recurrence;
use App\Models\Transaction;
use App\Models\User;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    /**
     * Show the user's transactions and the form to register new ones.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $request->validate(['month' => ['nullable', 'date_format:Y-m']]);

        $today = CarbonImmutable::today();
        $month = $request->filled('month') ? CarbonImmutable::createFromFormat('!Y-m', $request->string('month')->toString()) : $today;
        $plan = MonthPlan::for($user, $month ?: $today, $today);

        return Inertia::render('transactions/index', [
            'month' => $plan->month->format('Y-m'),
            'transactions' => $plan->transactions,
            'occurrences' => $plan->occurrences->map(fn (Occurrence $occurrence) => $occurrence->toArray($today))->values(),
            'summary' => $plan->summary(),
            'spending' => $plan->spendingByCategory(),
            'categories' => $user->categories()->orderBy('name')->get(['id', 'name', 'color']),
            'recurrences' => $user->recurrences()
                ->with(['account:id,name,currency', 'toAccount:id,name,currency', 'category:id,name,color'])
                ->orderBy('kind')
                ->orderByDesc('amount')
                ->get()
                ->map(fn (Recurrence $recurrence) => [
                    ...$recurrence->only(['id', 'account_id', 'description', 'amount']),
                    'kind' => $recurrence->kind->value,
                    'cadence' => $recurrence->cadence->value,
                    'starts_on' => $recurrence->starts_on->toDateString(),
                    'ends_on' => $recurrence->ends_on?->toDateString(),
                    'account' => $recurrence->account->only(['id', 'name', 'currency']),
                    'to_account_id' => $recurrence->to_account_id,
                    'category' => $recurrence->category?->only(['id', 'name', 'color']),
                    'to_account' => $recurrence->toAccount?->only(['id', 'name', 'currency']),
                    'per_month' => (int) round($recurrence->amount * $recurrence->cadence->perMonth()),
                ]),
            'accounts' => $user->accounts()
                ->with('bank:id,name')
                ->orderBy('name')
                ->get(['id', 'bank_id', 'name', 'currency']),
            'defaultAccountId' => $user->default_account_id,
        ]);
    }

    /**
     * Register a transaction on one of the user's accounts, or a transfer between two of them.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $owned = Rule::exists('accounts', 'id')->where('user_id', $user->id);

        $validated = $request->validate([
            'account_id' => ['required', $owned],
            'to_account_id' => ['required_if:kind,transfer', 'nullable', 'different:account_id', $owned],
            ...$this->rules(),
        ]);

        if ($validated['kind'] === 'transfer') {
            $from = $user->accounts()->whereKey($validated['account_id'])->firstOrFail();
            $to = $user->accounts()->whereKey($validated['to_account_id'])->firstOrFail();

            if ($from->currency !== $to->currency) {
                throw ValidationException::withMessages(['to_account_id' => __('Both accounts must use the same currency.')]);
            }

            Transfer::record($from, $to, Money::cents($validated['amount']), $validated['date'], $validated['description']);
        } else {
            Transaction::create([
                'user_id' => $user->id,
                'account_id' => $validated['account_id'],
                ...$this->attributes($validated, $user),
            ]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction registered.')]);

        return back();
    }

    /**
     * Update one of the user's transactions. The account is fixed once registered; editing
     * a transfer updates both legs, each keeping its direction.
     */
    public function update(Request $request, Transaction $transaction): RedirectResponse
    {
        Gate::authorize('manage', $transaction);

        $validated = $request->validate($this->rules());

        if ($transaction->isTransfer()) {
            $cents = Money::cents($validated['amount']);

            $transaction->legs()->get()->each(fn (Transaction $leg) => $leg->update([
                'amount' => $leg->amount < 0 ? -$cents : $cents,
                'date' => $validated['date'],
                'description' => $validated['description'],
            ]));
        } else {
            $transaction->update($this->attributes($validated, $request->user()));
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction updated.')]);

        return back();
    }

    /**
     * Delete one of the user's transactions; a transfer goes with both legs.
     */
    public function destroy(Request $request, Transaction $transaction): RedirectResponse
    {
        Gate::authorize('manage', $transaction);

        $transaction->isTransfer() ? $transaction->legs()->delete() : $transaction->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction deleted.')]);

        return back();
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function rules(): array
    {
        return [
            'kind' => ['required', Rule::in(['income', 'expense', 'transfer'])],
            'amount' => ['required', 'numeric', 'gt:0', 'decimal:0,2', 'max:9999999999'],
            'date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:64'],
        ];
    }

    /**
     * Turn validated form input into the stored columns: signed cents.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function attributes(array $validated, User $user): array
    {
        $cents = Money::cents($validated['amount']);

        return [
            'amount' => $validated['kind'] === 'expense' ? -$cents : $cents,
            'date' => $validated['date'],
            'description' => $validated['description'],
            // Typing a category that does not exist yet creates it.
            'category_id' => Category::named($user, $validated['category'] ?? null)?->id,
        ];
    }
}
