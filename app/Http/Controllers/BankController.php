<?php

namespace App\Http\Controllers;

use App\Models\Bank;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class BankController extends Controller
{
    /**
     * Find banks in the shared catalog as the user types: "san" finds Santander.
     */
    public function search(Request $request): JsonResponse
    {
        $query = $request->string('q')->trim()->toString();

        return response()->json($query === '' ? [] : Bank::search($query));
    }

    /**
     * Add a bank to the shared catalog. Anyone can; a name that already exists, in any
     * capitalisation, is the existing bank rather than a duplicate.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'country' => ['nullable', 'alpha', 'size:2'],
            'bic' => ['nullable', 'alphanum', 'min:8', 'max:11', Rule::unique(Bank::class)],
        ]);

        $bank = Bank::named($validated['name'], $request->user());

        if ($bank->wasRecentlyCreated) {
            $bank->update(array_filter(Arr::only($validated, ['country', 'bic'])));
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $bank->wasRecentlyCreated ? __('Bank created.') : __(':bank was already in the catalog.', ['bank' => $bank->name]),
        ]);

        return back();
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
