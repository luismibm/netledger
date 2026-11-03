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

    public function test_regular_users_cannot_manage_banks()
    {
        $user = User::factory()->create();
        $bank = Bank::factory()->create();

        $this->actingAs($user)->post(route('banks.store'), ['name' => 'Nope'])->assertForbidden();
        $this->actingAs($user)->put(route('banks.update', $bank), ['name' => 'Nope'])->assertForbidden();
        $this->actingAs($user)->delete(route('banks.destroy', $bank))->assertForbidden();

        $this->assertDatabaseCount('banks', 1);
        $this->assertNotSame('Nope', $bank->fresh()->name);
    }

    public function test_an_admin_can_create_update_and_delete_a_bank()
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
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

    public function test_bank_names_are_unique()
    {
        $admin = User::factory()->admin()->create();
        Bank::factory()->create(['name' => 'Caixa']);

        $this->actingAs($admin)
            ->post(route('banks.store'), ['name' => 'Caixa'])
            ->assertSessionHasErrors('name');
    }
}
