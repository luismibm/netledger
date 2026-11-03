<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

        return Inertia::render('transactions/index', [
            'transactions' => $user->transactions()
                ->with('account:id,name,currency')
                ->latest('date')
                ->latest()
                ->paginate(25)
                ->withQueryString(),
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

        return to_route('transactions.index');
    }

    /**
     * Update one of the user's transactions. The account is fixed once registered.
     */
    public function update(Request $request, Transaction $transaction): RedirectResponse
    {
        abort_unless($transaction->user_id === $request->user()->id, 403);

        $transaction->update($this->attributes($request->validate($this->rules())));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Transaction updated.')]);

        return back();
    }

    /**
     * Delete one of the user's transactions.
     */
    public function destroy(Request $request, Transaction $transaction): RedirectResponse
    {
        abort_unless($transaction->user_id === $request->user()->id, 403);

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
        $cents = (int) round((float) $validated['amount'] * 100);

        return [
            'amount' => $validated['kind'] === 'expense' ? -$cents : $cents,
            'date' => $validated['date'],
            'description' => $validated['description'],
        ];
    }
}
