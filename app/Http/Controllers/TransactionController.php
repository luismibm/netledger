<?php

namespace App\Http\Controllers;

use App\Ledger\MonthPlan;
use App\Ledger\Occurrence;
use App\Models\Recurrence;
use App\Models\Transaction;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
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
            'recurrences' => $user->recurrences()
                ->with('account:id,name,currency')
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
     * Register a transaction on one of the user's accounts.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'account_id' => ['required', Rule::exists('accounts', 'id')->where('user_id', $user->id)],
            ...$this->rules(),
        ]);

        Transaction::create([
            'user_id' => $user->id,
            'account_id' => $validated['account_id'],
            ...$this->attributes($validated),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction registered.')]);

        return back();
    }

    /**
     * Update one of the user's transactions. The account is fixed once registered.
     */
    public function update(Request $request, Transaction $transaction): RedirectResponse
    {
        Gate::authorize('manage', $transaction);

        $transaction->update($this->attributes($request->validate($this->rules())));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction updated.')]);

        return back();
    }

    /**
     * Delete one of the user's transactions.
     */
    public function destroy(Request $request, Transaction $transaction): RedirectResponse
    {
        Gate::authorize('manage', $transaction);

        $transaction->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction deleted.')]);

        return back();
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function rules(): array
    {
        return [
            'kind' => ['required', Rule::in(['income', 'expense'])],
            'amount' => ['required', 'numeric', 'gt:0', 'decimal:0,2', 'max:9999999999'],
            'date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:255'],
        ];
    }

    /**
     * Turn validated form input into the stored columns: signed cents.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function attributes(array $validated): array
    {
        $cents = Money::cents($validated['amount']);

        return [
            'amount' => $validated['kind'] === 'expense' ? -$cents : $cents,
            'date' => $validated['date'],
            'description' => $validated['description'],
        ];
    }
}
