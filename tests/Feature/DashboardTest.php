<?php

namespace Tests\Feature;

use App\Http\Controllers\DashboardController;
use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertOk();
    }

    public function test_the_summary_adds_the_opening_balance_and_this_months_flows()
    {
        $this->travelTo('2026-11-15');

        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['currency' => 'EUR', 'opening_balance' => 100000]);
        Transaction::factory()->for($account)->create(['amount' => 250000, 'date' => '2026-11-01']);
        Transaction::factory()->for($account)->create(['amount' => -40000, 'date' => '2026-11-10']);
        Transaction::factory()->for($account)->create(['amount' => -5000, 'date' => '2026-11-12']);
        Transaction::factory()->for($account)->create(['amount' => -99900, 'date' => '2026-10-31']);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->has('summary', 1)
                ->where('summary.0.currency', 'EUR')
                ->where('summary.0.balance', 205100)
                ->where('summary.0.income', 250000)
                ->where('summary.0.expenses', 45000)
                ->has('accounts', 1)
                ->has('recent', 4));
    }

    public function test_the_summary_is_split_by_currency_and_ignores_other_users()
    {
        $this->travelTo('2026-11-15');

        $user = User::factory()->create();
        $eur = Account::factory()->for($user)->create(['currency' => 'EUR']);
        $usd = Account::factory()->for($user)->create(['currency' => 'USD']);
        Transaction::factory()->for($eur)->create(['amount' => 1000, 'date' => '2026-11-02']);
        Transaction::factory()->for($usd)->create(['amount' => -300, 'date' => '2026-11-03']);
        Transaction::factory()->create(['amount' => 777777, 'date' => '2026-11-04']);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('summary', 2)
                ->where('summary.0.currency', 'EUR')
                ->where('summary.0.balance', 1000)
                ->where('summary.1.currency', 'USD')
                ->where('summary.1.expenses', 300)
                ->where('summary.1.income', 0));
    }

    public function test_the_recent_list_is_capped_and_newest_first()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        foreach (range(1, 15) as $day) {
            Transaction::factory()->for($account)->create(['date' => sprintf('2026-10-%02d', $day)]);
        }

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('recent', DashboardController::RECENT_LIMIT)
                ->where('recent.0.date', '2026-10-15')
                ->where('transactionsCount', 15));
    }

    public function test_each_recent_transaction_carries_the_balance_right_after_it()
    {
        $user = User::factory()->create();
        $eur = Account::factory()->for($user)->create(['currency' => 'EUR', 'opening_balance' => 10000]);
        $usd = Account::factory()->for($user)->create(['currency' => 'USD', 'opening_balance' => 0]);
        Transaction::factory()->for($eur)->create(['amount' => 5000, 'date' => '2026-10-01']);
        Transaction::factory()->for($usd)->create(['amount' => 700, 'date' => '2026-10-02']);
        Transaction::factory()->for($eur)->create(['amount' => -2500, 'date' => '2026-10-03']);

        // EUR: 10000 + 5000 - 2500 = 12500 now, 15000 before the last expense.
        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('recent.0.amount', -2500)
                ->where('recent.0.balance_after', 12500)
                ->where('recent.1.amount', 700)
                ->where('recent.1.balance_after', 700)
                ->where('recent.2.amount', 5000)
                ->where('recent.2.balance_after', 15000));
    }

    public function test_the_summary_charts_the_last_twelve_months_of_flow()
    {
        $this->travelTo('2026-11-15');

        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['currency' => 'EUR']);
        Transaction::factory()->for($account)->create(['amount' => 300000, 'date' => '2026-11-01']);
        Transaction::factory()->for($account)->create(['amount' => -1000, 'date' => '2026-11-02']);
        Transaction::factory()->for($account)->create(['amount' => -2000, 'date' => '2026-11-03']);
        Transaction::factory()->for($account)->create(['amount' => -50000, 'date' => '2025-12-20']);
        Transaction::factory()->for($account)->create(['amount' => -99900, 'date' => '2025-11-30']);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.0.income_count', 1)
                ->where('summary.0.expenses_count', 2)
                ->has('summary.0.months', DashboardController::FLOW_MONTHS)
                ->where('summary.0.months.0', ['month' => '2025-12', 'income' => 0, 'expenses' => 50000])
                ->where('summary.0.months.1', ['month' => '2026-01', 'income' => 0, 'expenses' => 0])
                ->where('summary.0.months.11', ['month' => '2026-11', 'income' => 300000, 'expenses' => 3000]));
    }

    public function test_a_user_without_accounts_gets_an_empty_summary()
    {
        $this->actingAs(User::factory()->create())
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('summary', 0)
                ->has('accounts', 0)
                ->has('recent', 0));
    }
}
