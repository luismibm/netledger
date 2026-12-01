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
        $mine = Transaction::factory()->for($account)->create(['date' => '2026-11-10']);
        Transaction::factory()->create(['date' => '2026-11-10']);

        $this->actingAs($user)
            ->get(route('transactions.index', ['month' => '2026-11']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('transactions/index')
                ->where('month', '2026-11')
                ->has('transactions', 1)
                ->where('transactions.0.id', $mine->id)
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
            ->assertRedirect();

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

    public function test_a_user_can_update_a_transaction_and_flip_its_sign()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $transaction = Transaction::factory()->for($account)->create(['amount' => -1999]);

        $this->actingAs($user)
            ->put(route('transactions.update', $transaction), [
                'kind' => 'income',
                'amount' => '25.50',
                'date' => '2026-10-31',
                'description' => 'Refund',
            ])
            ->assertRedirect();

        $transaction->refresh();
        $this->assertSame(2550, $transaction->amount);
        $this->assertSame('Refund', $transaction->description);
        $this->assertSame('2026-10-31', $transaction->date->toDateString());
    }

    public function test_the_account_cannot_be_changed_when_updating()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $other = Account::factory()->for($user)->create();
        $transaction = Transaction::factory()->for($account)->create();

        $this->actingAs($user)->put(route('transactions.update', $transaction), [
            'account_id' => $other->id,
            'kind' => 'expense',
            'amount' => '5',
            'date' => '2026-11-02',
            'description' => 'Same account',
        ]);

        $this->assertTrue($transaction->fresh()->account->is($account));
    }

    public function test_an_update_is_validated_like_a_registration()
    {
        $user = User::factory()->create();
        $transaction = Transaction::factory()->for(Account::factory()->for($user)->create())->create();

        $this->actingAs($user)
            ->put(route('transactions.update', $transaction), [
                'kind' => 'expense',
                'amount' => '-5',
                'date' => '2026-11-02',
                'description' => '',
            ])
            ->assertSessionHasErrors(['amount', 'description']);
    }

    public function test_a_user_can_delete_a_transaction()
    {
        $user = User::factory()->create();
        $transaction = Transaction::factory()->for(Account::factory()->for($user)->create())->create();

        $this->actingAs($user)->delete(route('transactions.destroy', $transaction))->assertRedirect();

        $this->assertModelMissing($transaction);
    }

    public function test_a_user_cannot_update_or_delete_another_users_transaction()
    {
        $user = User::factory()->create();
        $foreign = Transaction::factory()->create(['description' => 'Original']);

        $this->actingAs($user)
            ->put(route('transactions.update', $foreign), [
                'kind' => 'income',
                'amount' => '1',
                'date' => '2026-11-02',
                'description' => 'Hijacked',
            ])
            ->assertForbidden();

        $this->actingAs($user)->delete(route('transactions.destroy', $foreign))->assertForbidden();

        $this->assertSame('Original', $foreign->fresh()->description);
    }
}
