<?php

namespace App\Http\Controllers;

use App\Models\Account;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Show the user's balance, this month's cash flow and latest activity.
     */
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $accounts = $user->accounts()
            ->with('bank:id,name')
            ->withSum('transactions as transactions_total', 'amount')
            ->orderBy('name')
            ->get();

        // Accounts in different currencies cannot be added up, so everything is grouped by currency.
        $flows = DB::table('transactions')
            ->join('accounts', 'accounts.id', '=', 'transactions.account_id')
            ->where('transactions.user_id', $user->id)
            ->whereBetween('transactions.date', [now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString()])
            ->groupBy('accounts.currency')
            ->selectRaw('accounts.currency, SUM(CASE WHEN transactions.amount > 0 THEN transactions.amount ELSE 0 END) AS income, SUM(CASE WHEN transactions.amount < 0 THEN -transactions.amount ELSE 0 END) AS expenses')
            ->get()
            ->keyBy('currency');

        $summary = $accounts->groupBy('currency')->map(fn ($group, $currency) => [
            'currency' => $currency,
            'balance' => $group->sum('balance'),
            'income' => (int) $flows->get($currency)?->income,
            'expenses' => (int) $flows->get($currency)?->expenses,
        ])->values();

        return Inertia::render('dashboard', [
            'summary' => $summary,
            'accounts' => $accounts->each(fn (Account $account) => $account->append('balance')->makeHidden('transactions_total')),
            'recent' => $user->transactions()
                ->with('account:id,name,currency')
                ->latest('date')
                ->latest()
                ->limit(5)
                ->get(),
        ]);
    }
}
