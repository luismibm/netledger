<?php

namespace Tests\Feature\Settings;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BalanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get(route('balances.edit'))->assertRedirect(route('login'));
    }

    public function test_the_page_lists_only_the_users_own_accounts()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['opening_balance' => 150000]);
        Account::factory()->create();

        $this->actingAs($user)
            ->get(route('balances.edit'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/balances')
                ->has('accounts', 1)
                ->where('accounts.0.id', $account->id)
                ->where('accounts.0.opening_balance', 150000));
    }

    public function test_opening_balances_are_stored_as_signed_cents()
    {
        $user = User::factory()->create();
        $checking = Account::factory()->for($user)->create();
        $card = Account::factory()->for($user)->create();

        $this->actingAs($user)
            ->put(route('balances.update'), [
                'balances' => [$checking->id => '1234.56', $card->id => '-50'],
            ])
            ->assertRedirect(route('balances.edit'));

        $this->assertSame(123456, $checking->fresh()->opening_balance);
        $this->assertSame(-5000, $card->fresh()->opening_balance);
    }

    public function test_another_users_account_is_left_untouched()
    {
        $user = User::factory()->create();
        $foreign = Account::factory()->create(['opening_balance' => 100]);

        $this->actingAs($user)->put(route('balances.update'), [
            'balances' => [$foreign->id => '999'],
        ]);

        $this->assertSame(100, $foreign->fresh()->opening_balance);
    }

    public function test_balances_must_be_numbers_with_at_most_two_decimals()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        foreach (['abc', '1.999', ''] as $value) {
            $this->actingAs($user)
                ->put(route('balances.update'), ['balances' => [$account->id => $value]])
                ->assertSessionHasErrors("balances.{$account->id}");
        }
    }

    public function test_the_account_balance_is_the_opening_balance_plus_its_transactions()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['opening_balance' => 10000]);
        Transaction::factory()->for($account)->create(['amount' => -2500]);
        Transaction::factory()->for($account)->create(['amount' => 500]);

        $this->actingAs($user)
            ->get(route('accounts.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('accounts.0.balance', 8000)
                ->missing('accounts.0.transactions_total'));
    }
}
