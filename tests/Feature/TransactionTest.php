<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TransactionTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get(route('transactions.index'))->assertRedirect(route('login'));
    }

    public function test_the_index_only_lists_the_users_own_transactions()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $mine = Transaction::factory()->for($account)->create();
        Transaction::factory()->create();

        $this->actingAs($user)
            ->get(route('transactions.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('transactions/index')
                ->has('transactions.data', 1)
                ->where('transactions.data.0.id', $mine->id)
                ->has('accounts', 1));
    }

    public function test_an_expense_is_stored_as_negative_cents()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        $this->actingAs($user)
            ->post(route('transactions.store'), [
                'account_id' => $account->id,
                'kind' => 'expense',
                'amount' => '19.99',
                'date' => '2026-11-02',
                'description' => 'Groceries',
            ])
            ->assertRedirect(route('transactions.index'));

        $transaction = $account->transactions()->sole();
        $this->assertSame(-1999, $transaction->amount);
        $this->assertSame($user->id, $transaction->user_id);
        $this->assertSame('2026-11-02', $transaction->date->toDateString());
    }

    public function test_an_income_is_stored_as_positive_cents()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        $this->actingAs($user)->post(route('transactions.store'), [
            'account_id' => $account->id,
            'kind' => 'income',
            'amount' => '1200',
            'date' => '2026-11-01',
            'description' => 'Payroll',
        ]);

        $this->assertSame(120000, $account->transactions()->sole()->amount);
    }

    public function test_a_transaction_cannot_be_registered_on_another_users_account()
    {
        $user = User::factory()->create();
        $foreign = Account::factory()->create();

        $this->actingAs($user)
            ->post(route('transactions.store'), [
                'account_id' => $foreign->id,
                'kind' => 'expense',
                'amount' => '5',
                'date' => '2026-11-02',
                'description' => 'Sneaky',
            ])
            ->assertSessionHasErrors('account_id');

        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_the_amount_must_be_positive_with_at_most_two_decimals()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        foreach (['0', '-5', '1.999', 'abc'] as $amount) {
            $this->actingAs($user)
                ->post(route('transactions.store'), [
                    'account_id' => $account->id,
                    'kind' => 'expense',
                    'amount' => $amount,
                    'date' => '2026-11-02',
                    'description' => 'Bad',
                ])
                ->assertSessionHasErrors('amount');
        }
    }
}
