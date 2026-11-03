<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Bank;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    /**
     * Show the user's accounts and the bank catalog.
     */
    public function index(Request $request): Response
    {
        return Inertia::render('accounts/index', [
            'banks' => Bank::query()->withCount('accounts')->orderBy('name')->get(),
            'accounts' => $request->user()->accounts()
                ->with('bank:id,name')
                ->withSum('transactions as balance', 'amount')
                ->orderBy('name')
                ->get(),
            'can' => [
                'manageBanks' => Gate::allows('manage-banks'),
            ],
        ]);
    }

    /**
     * Create an account for the user.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'bank_id' => ['required', Rule::exists(Bank::class, 'id')],
            'currency' => ['required', 'alpha', 'size:3'],
            'iban' => ['nullable', 'alphanum', 'max:34'],
        ]);

        $request->user()->accounts()->create([
            ...$validated,
            'currency' => strtoupper($validated['currency']),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account created.')]);

        return to_route('accounts.index');
    }

    /**
     * Update one of the user's accounts. The currency is fixed once created.
     */
    public function update(Request $request, Account $account): RedirectResponse
    {
        abort_unless($account->user_id === $request->user()->id, 403);

        $account->update($request->validate([
            'name' => ['required', 'string', 'max:255'],
            'bank_id' => ['required', Rule::exists(Bank::class, 'id')],
            'iban' => ['nullable', 'alphanum', 'max:34'],
        ]));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account updated.')]);

        return to_route('accounts.index');
    }

    /**
     * Delete one of the user's accounts along with its transactions.
     */
    public function destroy(Request $request, Account $account): RedirectResponse
    {
        abort_unless($account->user_id === $request->user()->id, 403);

        $account->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account deleted.')]);

        return to_route('accounts.index');
    }
}
