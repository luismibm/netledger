<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Bank;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_index_lists_the_users_accounts_with_their_balance()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        Transaction::factory()->for($account)->create(['amount' => 1000]);
        Transaction::factory()->for($account)->create(['amount' => -250]);
        Account::factory()->create();

        $this->actingAs($user)
            ->get(route('accounts.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('accounts/index')
                ->has('accounts', 1)
                ->where('accounts.0.balance', 750)
                ->where('can.manageBanks', false));
    }

    public function test_a_user_can_create_an_account_on_an_existing_bank()
    {
        $user = User::factory()->create();
        $bank = Bank::factory()->create();

        $this->actingAs($user)
            ->post(route('accounts.store'), [
                'name' => 'Nómina',
                'bank_id' => $bank->id,
                'currency' => 'eur',
                'iban' => null,
            ])
            ->assertRedirect(route('accounts.index'));

        $account = $user->accounts()->sole();
        $this->assertSame('EUR', $account->currency);
        $this->assertTrue($account->bank->is($bank));
    }

    public function test_an_account_can_name_a_bank_that_is_not_in_the_catalog_yet()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('accounts.store'), [
            'name' => 'Cartera de Fondos',
            'bank_name' => 'Indexa Capital',
            'currency' => 'EUR',
        ])->assertRedirect(route('accounts.index'));

        $bank = Bank::sole();
        $this->assertSame('Indexa Capital', $bank->name);
        $this->assertSame($user->id, $bank->created_by);
        $this->assertSame($bank->id, $user->accounts()->sole()->bank_id);
    }

    public function test_naming_a_bank_that_exists_in_another_case_uses_the_existing_one()
    {
        $santander = Bank::factory()->create(['name' => 'Santander']);
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('accounts.store'), [
            'name' => 'Cuenta Corriente',
            'bank_name' => 'SANTANDER',
            'currency' => 'EUR',
        ]);

        $this->assertDatabaseCount('banks', 1);
        $this->assertSame($santander->id, $user->accounts()->sole()->bank_id);
    }

    public function test_an_account_needs_an_existing_bank()
    {
        $this->actingAs(User::factory()->create())
            ->post(route('accounts.store'), [
                'name' => 'Ghost',
                'bank_id' => '01a19dc8-f130-727c-9e77-ea0289733042',
                'currency' => 'EUR',
            ])
            ->assertSessionHasErrors('bank_id');
    }

    public function test_the_currency_cannot_be_changed_after_creation()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['currency' => 'EUR']);

        $this->actingAs($user)->put(route('accounts.update', $account), [
            'name' => 'Renamed',
            'bank_id' => $account->bank_id,
            'currency' => 'USD',
        ]);

        $account->refresh();
        $this->assertSame('Renamed', $account->name);
        $this->assertSame('EUR', $account->currency);
    }

    public function test_a_user_cannot_update_or_delete_another_users_account()
    {
        $user = User::factory()->create();
        $foreign = Account::factory()->create();

        $this->actingAs($user)
            ->put(route('accounts.update', $foreign), [
                'name' => 'Mine now',
                'bank_id' => $foreign->bank_id,
            ])
            ->assertForbidden();

        $this->actingAs($user)->delete(route('accounts.destroy', $foreign))->assertForbidden();

        $this->assertModelExists($foreign);
    }

    public function test_deleting_an_account_deletes_its_transactions()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        Transaction::factory()->for($account)->create();

        $this->actingAs($user)->delete(route('accounts.destroy', $account))->assertRedirect(route('accounts.index'));

        $this->assertModelMissing($account);
        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_the_first_account_becomes_the_default_but_later_ones_do_not()
    {
        $user = User::factory()->create();
        $bank = Bank::factory()->create();
        $payload = ['bank_id' => $bank->id, 'currency' => 'EUR'];

        $this->actingAs($user)->post(route('accounts.store'), ['name' => 'First', ...$payload]);
        $this->actingAs($user)->post(route('accounts.store'), ['name' => 'Second', ...$payload]);

        $first = $user->accounts()->where('name', 'First')->sole();
        $this->assertSame($first->id, $user->fresh()->default_account_id);
    }

    public function test_a_user_can_make_an_account_the_default_when_editing_it()
    {
        $user = User::factory()->create();
        $first = Account::factory()->for($user)->create();
        $second = Account::factory()->for($user)->create();
        $user->forceFill(['default_account_id' => $first->id])->save();

        $this->actingAs($user)
            ->put(route('accounts.update', $second), [
                'name' => $second->name,
                'bank_id' => $second->bank_id,
                'is_default' => '1',
            ])
            ->assertRedirect(route('accounts.index'));

        $this->assertSame($second->id, $user->fresh()->default_account_id);
    }

    public function test_turning_the_toggle_off_clears_the_default_only_for_that_account()
    {
        $user = User::factory()->create();
        $first = Account::factory()->for($user)->create();
        $second = Account::factory()->for($user)->create();
        $user->forceFill(['default_account_id' => $first->id])->save();

        $this->actingAs($user)->put(route('accounts.update', $second), [
            'name' => $second->name,
            'bank_id' => $second->bank_id,
        ]);
        $this->assertSame($first->id, $user->fresh()->default_account_id);

        $this->actingAs($user)->put(route('accounts.update', $first), [
            'name' => $first->name,
            'bank_id' => $first->bank_id,
        ]);
        $this->assertNull($user->fresh()->default_account_id);
    }

    public function test_a_user_cannot_set_another_users_account_as_default()
    {
        $user = User::factory()->create();
        $foreign = Account::factory()->create();

        $this->actingAs($user)
            ->put(route('accounts.update', $foreign), [
                'name' => $foreign->name,
                'bank_id' => $foreign->bank_id,
                'is_default' => '1',
            ])
            ->assertForbidden();

        $this->assertNull($user->fresh()->default_account_id);
    }

    public function test_the_default_account_is_exposed_to_the_pages()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $user->forceFill(['default_account_id' => $account->id])->save();

        $this->actingAs($user)
            ->get(route('accounts.index'))
            ->assertInertia(fn (Assert $page) => $page->where('defaultAccountId', $account->id));

        $this->actingAs($user)
            ->get(route('transactions.index'))
            ->assertInertia(fn (Assert $page) => $page->where('defaultAccountId', $account->id));
    }

    public function test_deleting_the_default_account_clears_the_default()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $user->forceFill(['default_account_id' => $account->id])->save();

        $this->actingAs($user)->delete(route('accounts.destroy', $account));

        $this->assertNull($user->fresh()->default_account_id);
    }

    public function test_a_user_with_a_default_account_can_still_be_deleted()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        Transaction::factory()->for($account)->create();
        $user->forceFill(['default_account_id' => $account->id])->save();

        $user->delete();

        $this->assertModelMissing($user);
        $this->assertModelMissing($account);
    }
}
