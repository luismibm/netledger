<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Support\Money;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BalanceController extends Controller
{
    /**
     * Show the opening balance of each of the user's accounts.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/balances', [
            'accounts' => $request->user()->accounts()
                ->with('bank:id,name')
                ->orderBy('name')
                ->get(['id', 'bank_id', 'name', 'currency', 'opening_balance']),
        ]);
    }

    /**
     * Update the opening balance of the user's accounts.
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'balances' => ['required', 'array'],
            'balances.*' => ['required', 'numeric', 'decimal:0,2', 'between:-9999999999,9999999999'],
        ]);

        foreach ($request->user()->accounts as $account) {
            if (array_key_exists($account->id, $validated['balances'])) {
                $account->update([
                    'opening_balance' => Money::cents($validated['balances'][$account->id]),
                ]);
            }
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Opening balances updated.')]);

        return to_route('balances.edit');
    }
}
