<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Bank;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BankTest extends TestCase
{
    use RefreshDatabase;

    public function test_any_user_can_add_a_bank_to_the_shared_catalog()
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->from(route('accounts.index'))
            ->post(route('banks.store'), ['name' => '  Indexa   Capital ', 'country' => 'es'])
            ->assertRedirect(route('accounts.index'));

        $bank = Bank::sole();
        $this->assertSame('Indexa Capital', $bank->name);
        $this->assertSame('es', $bank->country);
        $this->assertSame($user->id, $bank->created_by);
    }

    public function test_only_admins_can_rename_or_delete_a_bank()
    {
        $user = User::factory()->create();
        $bank = Bank::factory()->create();

        $this->actingAs($user)->put(route('banks.update', $bank), ['name' => 'Nope'])->assertForbidden();
        $this->actingAs($user)->delete(route('banks.destroy', $bank))->assertForbidden();

        $this->assertNotSame('Nope', $bank->fresh()->name);
    }

    public function test_search_finds_banks_by_part_of_their_name_starts_first()
    {
        Bank::factory()->create(['name' => 'Banco Santander']);
        Bank::factory()->create(['name' => 'Santander']);
        Bank::factory()->create(['name' => 'Indexa Capital']);

        $this->actingAs(User::factory()->create())
            ->getJson(route('banks.search', ['q' => 'SAN']))
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.name', 'Santander')
            ->assertJsonPath('1.name', 'Banco Santander');
    }

    public function test_search_treats_like_wildcards_literally()
    {
        Bank::factory()->create(['name' => 'Santander']);

        $this->actingAs(User::factory()->create())
            ->getJson(route('banks.search', ['q' => '%']))
            ->assertJsonCount(0);
    }

    public function test_an_admin_can_create_update_and_delete_a_bank()
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->from(route('accounts.index'))
            ->post(route('banks.store'), ['name' => 'Caixa', 'country' => 'es', 'bic' => 'CAIXESBBXXX'])
            ->assertRedirect(route('accounts.index'));

        $bank = Bank::sole();

        $this->actingAs($admin)->put(route('banks.update', $bank), ['name' => 'CaixaBank']);
        $this->assertSame('CaixaBank', $bank->fresh()->name);

        $this->actingAs($admin)->delete(route('banks.destroy', $bank));
        $this->assertModelMissing($bank);
    }

    public function test_a_bank_with_accounts_is_not_deleted()
    {
        $admin = User::factory()->admin()->create();
        $account = Account::factory()->create();

        $this->actingAs($admin)->delete(route('banks.destroy', $account->bank))->assertRedirect(route('accounts.index'));

        $this->assertModelExists($account->bank);
    }

    public function test_adding_a_bank_that_exists_in_any_case_reuses_it()
    {
        Bank::factory()->create(['name' => 'Santander']);

        $this->actingAs(User::factory()->create())->post(route('banks.store'), ['name' => 'santander ']);

        $this->assertDatabaseCount('banks', 1);
        $this->assertSame('Santander', Bank::sole()->name);
    }
}
