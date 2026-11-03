<?php

namespace App\Http\Controllers;

use App\Models\Bank;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class BankController extends Controller
{
    /**
     * Create a bank in the shared catalog.
     */
    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('manage-banks');

        Bank::create($this->validated($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Bank created.')]);

        return to_route('accounts.index');
    }

    /**
     * Update a bank in the shared catalog.
     */
    public function update(Request $request, Bank $bank): RedirectResponse
    {
        Gate::authorize('manage-banks');

        $bank->update($this->validated($request, $bank));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Bank updated.')]);

        return to_route('accounts.index');
    }

    /**
     * Delete a bank, as long as no account uses it.
     */
    public function destroy(Bank $bank): RedirectResponse
    {
        Gate::authorize('manage-banks');

        if ($bank->accounts()->exists()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('This bank still has accounts.')]);

            return to_route('accounts.index');
        }

        $bank->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Bank deleted.')]);

        return to_route('accounts.index');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Bank $bank = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255', Rule::unique(Bank::class)->ignore($bank)],
            'country' => ['nullable', 'alpha', 'size:2'],
            'bic' => ['nullable', 'alphanum', 'min:8', 'max:11', Rule::unique(Bank::class)->ignore($bank)],
        ]);
    }
}
