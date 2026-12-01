<?php

namespace App\Http\Controllers;

use App\Integrations\Indexa\Importer;
use App\Integrations\Indexa\PositionsCsv;
use App\Integrations\Indexa\ValuationCsv;
use App\Models\Account;
use App\Models\Lot;
use App\Models\Position;
use App\Models\Valuation;
use App\Support\Money;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class InvestmentController extends Controller
{
    /**
     * Show every investment account with what it holds, what went in and what it is worth.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $investments = $user->accounts()
            ->where(fn ($query) => $query->whereHas('positions')->orWhereHas('valuations'))
            ->with([
                'bank:id,name',
                'positions' => fn ($query) => $query->orderByDesc('value'),
                'valuations' => fn ($query) => $query->orderBy('date'),
                'lots' => fn ($query) => $query->orderBy('date'),
            ])
            ->withBalances()
            ->orderBy('name')
            ->get()
            ->map(function (Account $account) {
                $latest = $account->valuations->last();

                return [
                    'id' => $account->id,
                    'name' => $account->name,
                    'currency' => $account->currency,
                    'bank' => $account->bank->only(['id', 'name']),
                    'value' => $account->balance,
                    // The broker's own running total when there is a history; otherwise whatever
                    // the ledger moved into the account.
                    'contributed' => $latest !== null ? $latest->contributed : $account->book_balance,
                    'as_of' => $account->positions->max('as_of')?->toDateString(),
                    'positions' => $account->positions->map(fn (Position $position) => $this->position($position, $account->lots->where('isin', $position->isin)))->values(),
                    'history' => $account->valuations->map(fn (Valuation $valuation) => [
                        'date' => $valuation->date->toDateString(),
                        'value' => $valuation->value,
                        'contributed' => $valuation->contributed,
                        'gain' => $valuation->gain,
                        'index' => $valuation->index,
                    ])->values(),
                ];
            });

        return Inertia::render('investments/index', [
            'investments' => $investments,
            'accounts' => $user->accounts()->with('bank:id,name')->orderBy('name')->get(['id', 'bank_id', 'name', 'currency']),
        ]);
    }

    /**
     * A holding with its purchase lots, each valued at today's unit price. With lots, the cost is
     * their sum; without them, whatever was entered by hand.
     *
     * @param  Collection<int, Lot>  $lots
     * @return array<string, mixed>
     */
    private function position(Position $position, Collection $lots): array
    {
        $price = (float) $position->price;

        return [
            ...$position->only(['id', 'name', 'isin', 'units', 'price', 'value']),
            'cost' => $lots->isEmpty() ? $position->cost : (int) $lots->sum('cost'),
            'lots' => $lots->map(fn (Lot $lot) => [
                'id' => $lot->id,
                'date' => $lot->date->toDateString(),
                'units' => $lot->units,
                'cost' => $lot->cost,
                'value' => Money::cents((float) $lot->units * $price),
            ])->values()->all(),
        ];
    }

    /**
     * Store an Indexa Capital export on an account: its positions or its value history,
     * whichever the file turns out to be.
     */
    public function import(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'account_id' => ['required', Rule::exists(Account::class, 'id')->where('user_id', $user->id)],
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:2048'],
        ]);

        /** @var UploadedFile $file */
        $file = $validated['file'];
        $contents = $file->getContent();
        $account = $user->accounts()->whereKey($validated['account_id'])->firstOrFail();

        try {
            if (ValuationCsv::matches($contents)) {
                $history = ValuationCsv::parse($contents);
                Importer::valuations($account, $history);
                $message = trans_choice(':count day of history imported.|:count days of history imported.', count($history));
            } else {
                $positions = PositionsCsv::parse($contents);
                $asOf = $this->dateFromFilename($file->getClientOriginalName()) ?? now()->toDateString();
                Importer::positions($account, $positions, $asOf);
                $message = trans_choice(':count position imported.|:count positions imported.', count($positions));
            }
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages(['file' => $exception->getMessage()]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('investments.index');
    }

    /**
     * Indexa names its exports `Posiciones_<account>_<YYYY-MM-DD>.csv`; that date is the snapshot's.
     */
    private function dateFromFilename(string $filename): ?string
    {
        if (! preg_match('/(\d{4}-\d{2}-\d{2})\.csv$/i', $filename, $matches)) {
            return null;
        }

        return Carbon::canBeCreatedFromFormat($matches[1], 'Y-m-d') ? $matches[1] : null;
    }
}
