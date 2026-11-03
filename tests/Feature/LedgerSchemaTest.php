<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Bank;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class LedgerSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_can_register_a_transaction_on_an_account_of_a_bank()
    {
        $user = User::factory()->create();
        $bank = Bank::factory()->create();
        $account = Account::factory()->for($user)->for($bank)->create();

        $transaction = Transaction::factory()->for($account)->create(['amount' => -1250]);

        $this->assertTrue($transaction->user->is($user));
        $this->assertTrue($transaction->account->bank->is($bank));
        $this->assertSame(-1250, $transaction->fresh()->amount);
        $this->assertCount(1, $user->transactions);
    }

    public function test_an_account_requires_an_existing_bank()
    {
        $this->expectException(QueryException::class);

        Account::factory()->create(['bank_id' => (string) Str::uuid()]);
    }

    public function test_a_bank_with_accounts_cannot_be_deleted()
    {
        $account = Account::factory()->create();

        $this->expectException(QueryException::class);

        $account->bank->delete();
    }
}
