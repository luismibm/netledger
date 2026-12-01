<?php

namespace Tests\Feature;

use App\Enums\RecurrenceKind;
use App\Models\Account;
use App\Models\Recurrence;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TransferTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_transfer_records_two_linked_legs_that_move_both_balances()
    {
        $user = User::factory()->create();
        [$from, $to] = Account::factory()->for($user)->count(2)->create(['currency' => 'EUR', 'opening_balance' => 0]);

        $this->actingAs($user)->post(route('transactions.store'), [
            'kind' => 'transfer', 'account_id' => $from->id, 'to_account_id' => $to->id,
            'amount' => '1000', 'date' => '2026-11-24', 'description' => 'Aporte mensual a Indexa',
        ])->assertRedirect();

        $legs = Transaction::query()->orderBy('amount')->get();
        $this->assertCount(2, $legs);
        $this->assertSame([-100000, 100000], $legs->pluck('amount')->all());
        $this->assertSame([$from->id, $to->id], $legs->pluck('account_id')->all());
        $this->assertNotNull($legs[0]->transfer_id);
        $this->assertSame($legs[0]->transfer_id, $legs[1]->transfer_id);
    }

    public function test_transfers_need_two_different_own_accounts_in_the_same_currency()
    {
        $user = User::factory()->create();
        $eur = Account::factory()->for($user)->create(['currency' => 'EUR']);
        $usd = Account::factory()->for($user)->create(['currency' => 'USD']);
        $foreign = Account::factory()->create(['currency' => 'EUR']);
        $base = ['kind' => 'transfer', 'account_id' => $eur->id, 'amount' => '10', 'date' => '2026-11-24', 'description' => 'x'];

        $this->actingAs($user)->post(route('transactions.store'), $base)->assertSessionHasErrors('to_account_id');
        $this->actingAs($user)->post(route('transactions.store'), [...$base, 'to_account_id' => $eur->id])->assertSessionHasErrors('to_account_id');
        $this->actingAs($user)->post(route('transactions.store'), [...$base, 'to_account_id' => $foreign->id])->assertSessionHasErrors('to_account_id');
        $this->actingAs($user)->post(route('transactions.store'), [...$base, 'to_account_id' => $usd->id])->assertSessionHasErrors('to_account_id');

        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_editing_or_deleting_one_leg_changes_both()
    {
        $user = User::factory()->create();
        [$from, $to] = Account::factory()->for($user)->count(2)->create(['currency' => 'EUR']);
        $this->actingAs($user)->post(route('transactions.store'), [
            'kind' => 'transfer', 'account_id' => $from->id, 'to_account_id' => $to->id,
            'amount' => '1000', 'date' => '2026-11-24', 'description' => 'Ahorro',
        ]);
        $incoming = Transaction::query()->where('amount', '>', 0)->sole();

        $this->actingAs($user)->put(route('transactions.update', $incoming), [
            'kind' => 'transfer', 'amount' => '250', 'date' => '2026-11-25', 'description' => 'Ahorro extra',
        ])->assertRedirect();

        $this->assertSame([-25000, 25000], Transaction::query()->orderBy('amount')->pluck('amount')->all());
        $this->assertSame(['Ahorro extra'], Transaction::query()->distinct()->pluck('description')->all());

        $this->actingAs($user)->delete(route('transactions.destroy', $incoming))->assertRedirect();
        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_transfers_are_neither_income_nor_spending()
    {
        $this->travelTo('2026-11-20');
        $user = User::factory()->create();
        [$from, $to] = Account::factory()->for($user)->count(2)->create(['currency' => 'EUR', 'opening_balance' => 0]);
        Transaction::factory()->for($from)->create(['amount' => 200000, 'date' => '2026-11-01']);
        $this->actingAs($user)->post(route('transactions.store'), [
            'kind' => 'transfer', 'account_id' => $from->id, 'to_account_id' => $to->id,
            'amount' => '1000', 'date' => '2026-11-10', 'description' => 'Aporte',
        ]);

        $this->actingAs($user)->get(route('transactions.index'))->assertInertia(fn (Assert $page) => $page
            ->where('summary.0.income_received', 200000)
            ->where('summary.0.spent', 0)
            ->where('summary.0.projected', 200000));

        $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->where('summary.0.balance', 200000)
            ->where('summary.0.income', 200000)
            ->where('summary.0.expenses', 0));
    }

    public function test_paying_a_recurring_transfer_records_both_legs_and_fulfils_the_due_date_once()
    {
        $user = User::factory()->create();
        [$from, $to] = Account::factory()->for($user)->count(2)->create(['currency' => 'EUR']);

        $this->actingAs($user)->post(route('recurrences.store'), [
            'account_id' => $from->id, 'to_account_id' => $to->id, 'kind' => 'transfer',
            'description' => 'Aporte mensual a Indexa', 'amount' => '1000', 'cadence' => 'monthly', 'starts_on' => '2026-10-24',
        ])->assertRedirect();

        $recurrence = Recurrence::sole();
        $this->assertSame(RecurrenceKind::Transfer, $recurrence->kind);
        $this->assertSame($to->id, $recurrence->to_account_id);

        $this->actingAs($user)->post(route('recurrences.confirm', $recurrence), ['due_on' => '2026-11-24'])->assertRedirect();

        $this->assertSame([-100000, 100000], Transaction::query()->orderBy('amount')->pluck('amount')->all());
        $this->assertSame(1, $recurrence->transactions()->count());
    }
}
