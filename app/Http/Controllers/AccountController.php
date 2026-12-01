<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Bank;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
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
                ->withBalances()
                ->orderBy('name')
                ->get()
                ->each(fn (Account $account) => $account->append('balance')->makeHidden(['transactions_total', 'positions_value'])),
            'defaultAccountId' => $request->user()->default_account_id,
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
            ...$this->bankRules(),
            'currency' => ['required', 'alpha', 'size:3'],
            'iban' => ['nullable', 'alphanum', 'max:34'],
        ]);

        $user = $request->user();

        $account = $user->accounts()->create([
            ...Arr::except($validated, 'bank_name'),
            'bank_id' => $this->resolveBank($validated, $user),
            'currency' => strtoupper($validated['currency']),
        ]);

        if ($user->default_account_id === null) {
            $user->forceFill(['default_account_id' => $account->id])->save();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account created.')]);

        return to_route('accounts.index');
    }

    /**
     * Update one of the user's accounts. The currency is fixed once created.
     */
    public function update(Request $request, Account $account): RedirectResponse
    {
        $user = $request->user();

        Gate::authorize('manage', $account);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            ...$this->bankRules(),
            'iban' => ['nullable', 'alphanum', 'max:34'],
        ]);

        $account->update([
            ...Arr::except($validated, 'bank_name'),
            'bank_id' => $this->resolveBank($validated, $user),
        ]);

        if ($request->boolean('is_default')) {
            $user->forceFill(['default_account_id' => $account->id])->save();
        } elseif ($user->default_account_id === $account->id) {
            $user->forceFill(['default_account_id' => null])->save();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account updated.')]);

        return to_route('accounts.index');
    }

    /**
     * Delete one of the user's accounts along with its transactions.
     */
    public function destroy(Request $request, Account $account): RedirectResponse
    {
        Gate::authorize('manage', $account);

        $account->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account deleted.')]);

        return to_route('accounts.index');
    }

    /**
     * An account names a catalog bank by id, or by a name typed in the picker, which
     * adds it to the shared catalog when nobody has yet.
     *
     * @return array<string, list<mixed>>
     */
    private function bankRules(): array
    {
        return [
            'bank_id' => ['required_without:bank_name', 'nullable', Rule::exists(Bank::class, 'id')],
            'bank_name' => ['required_without:bank_id', 'nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function resolveBank(array $validated, User $user): string
    {
        if (filled($validated['bank_id'] ?? null)) {
            return (string) $validated['bank_id'];
        }

        return Bank::named((string) $validated['bank_name'], $user)->id;
    }
}
