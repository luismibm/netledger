<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * How many of the latest transactions the dashboard ledger shows.
     */
    public const RECENT_LIMIT = 12;

    /**
     * How many months of cash flow the dashboard charts, the current one included.
     */
    public const FLOW_MONTHS = 12;

    /**
     * Show the user's balance, this month's cash flow and latest activity.
     */
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $accounts = $user->accounts()
            ->with('bank:id,name')
            ->withBalances()
            ->orderBy('name')
            ->get();

        $firstMonth = now()->startOfMonth()->subMonths(self::FLOW_MONTHS - 1);

        // Accounts in different currencies cannot be added up, so everything is grouped by currency.
        $flows = DB::table('transactions')
            ->join('accounts', 'accounts.id', '=', 'transactions.account_id')
            ->where('transactions.user_id', $user->id)
            // Transfers between the user's own accounts are neither income nor expenses.
            ->whereNull('transactions.transfer_id')
            ->whereBetween('transactions.date', [$firstMonth->toDateString(), now()->endOfMonth()->toDateString()])
            ->groupBy('accounts.currency', 'month')
            ->selectRaw("accounts.currency, to_char(transactions.date, 'YYYY-MM') AS month")
            ->selectRaw('SUM(CASE WHEN transactions.amount > 0 THEN transactions.amount ELSE 0 END) AS income')
            ->selectRaw('SUM(CASE WHEN transactions.amount < 0 THEN -transactions.amount ELSE 0 END) AS expenses')
            ->selectRaw('SUM(CASE WHEN transactions.amount > 0 THEN 1 ELSE 0 END) AS income_count')
            ->selectRaw('SUM(CASE WHEN transactions.amount < 0 THEN 1 ELSE 0 END) AS expenses_count')
            ->get()
            ->groupBy('currency');

        $months = collect(range(0, self::FLOW_MONTHS - 1))
            ->map(fn (int $offset) => $firstMonth->copy()->addMonths($offset)->format('Y-m'));
        $currentMonth = $months->last();

        $balances = $accounts->groupBy('currency')
            ->map(fn (Collection $group): int => $group->sum(fn (Account $account): int => $account->balance))
            ->sortKeys();

        $summary = $balances->map(function (int $balance, string $currency) use ($flows, $months, $currentMonth) {
            $byMonth = ($flows->get($currency) ?? collect())->keyBy('month');
            $thisMonth = $byMonth->get($currentMonth);

            return [
                'currency' => $currency,
                'balance' => $balance,
                'income' => (int) $thisMonth?->income,
                'expenses' => (int) $thisMonth?->expenses,
                'income_count' => (int) $thisMonth?->income_count,
                'expenses_count' => (int) $thisMonth?->expenses_count,
                'months' => $months->map(fn (string $month) => [
                    'month' => $month,
                    'income' => (int) $byMonth->get($month)?->income,
                    'expenses' => (int) $byMonth->get($month)?->expenses,
                ])->all(),
            ];
        })->values();

        return Inertia::render('dashboard', [
            'summary' => $summary,
            'accounts' => $accounts->each(fn (Account $account) => $account->append('balance')->makeHidden(['transactions_total', 'positions_value'])),
            // The running balance walks the ledger back, so it starts from the book balance:
            // market gains on investments are not transactions.
            'recent' => $this->recentWithRunningBalance(
                $user->transactions(),
                $accounts->groupBy('currency')
                    ->map(fn (Collection $group): int => $group->sum(fn (Account $account): int => $account->book_balance))
                    ->all(),
            ),
            'transactionsCount' => $user->transactions()->count(),
        ]);
    }

    /**
     * The latest transactions, newest first, each with the balance of its currency right after it.
     *
     * Walking back from today's balance and undoing one transaction at a time gives the
     * balance after each one, because the list holds every one of the newest transactions.
     *
     * @param  HasMany<Transaction, User>  $transactions
     * @param  array<string, int>  $balances  Today's book balance per currency.
     * @return Collection<int, Transaction>
     */
    private function recentWithRunningBalance(HasMany $transactions, array $balances): Collection
    {
        $running = $balances;

        return $transactions
            ->with('account:id,name,currency')
            ->latest('date')
            ->latest()
            ->limit(self::RECENT_LIMIT)
            ->get()
            ->each(function (Transaction $transaction) use (&$running) {
                $currency = $transaction->account->currency;

                $transaction->setAttribute('balance_after', $running[$currency]);
                $running[$currency] -= $transaction->amount;
            });
    }
}
