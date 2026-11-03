<?php

namespace Tests\Feature;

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

    public function test_the_recent_list_is_capped_at_five_and_newest_first()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        foreach (range(1, 7) as $day) {
            Transaction::factory()->for($account)->create(['date' => "2026-10-0{$day}"]);
        }

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('recent', 5)
                ->where('recent.0.date', '2026-10-07'));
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
