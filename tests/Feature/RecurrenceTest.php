<?php

namespace Tests\Feature;

use App\Enums\Cadence;
use App\Enums\RecurrenceKind;
use App\Models\Account;
use App\Models\Recurrence;
use App\Models\Transaction;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RecurrenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_monthly_recurrence_on_the_31st_lands_on_the_last_day_of_short_months()
    {
        $recurrence = Recurrence::factory()->make(['cadence' => Cadence::Monthly, 'starts_on' => '2026-01-31']);

        $dates = array_map(
            fn (CarbonImmutable $d) => $d->toDateString(),
            $recurrence->dueDatesBetween(CarbonImmutable::parse('2026-02-01'), CarbonImmutable::parse('2026-04-30')),
        );

        $this->assertSame(['2026-02-28', '2026-03-31', '2026-04-30'], $dates);
    }

    public function test_due_dates_stop_at_the_end_date_and_respect_the_cadence()
    {
        $yearly = Recurrence::factory()->make(['cadence' => Cadence::Yearly, 'starts_on' => '2025-03-10']);
        $ended = Recurrence::factory()->make(['cadence' => Cadence::Weekly, 'starts_on' => '2026-11-02', 'ends_on' => '2026-11-16']);
        $month = [CarbonImmutable::parse('2026-11-01'), CarbonImmutable::parse('2026-11-30')];

        $this->assertSame([], $yearly->dueDatesBetween(...$month));
        $this->assertCount(3, $ended->dueDatesBetween(...$month));
    }

    public function test_users_create_recurrences_with_positive_cents_and_the_kind_giving_the_sign()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        $this->actingAs($user)->post(route('recurrences.store'), [
            'account_id' => $account->id,
            'kind' => 'income',
            'description' => 'Nómina',
            'amount' => '1371.75',
            'cadence' => 'monthly',
            'starts_on' => '2026-01-26',
        ])->assertRedirect();

        $recurrence = $user->recurrences()->sole();
        $this->assertSame(137175, $recurrence->amount);
        $this->assertSame(RecurrenceKind::Income, $recurrence->kind);
        $this->assertSame(137175, $recurrence->expected());
    }

    public function test_recurrences_cannot_use_or_touch_someone_elses_things()
    {
        $user = User::factory()->create();
        $foreign = Recurrence::factory()->create();

        $this->actingAs($user)->post(route('recurrences.store'), [
            'account_id' => $foreign->account_id, 'kind' => 'bill', 'description' => 'x',
            'amount' => '1', 'cadence' => 'monthly', 'starts_on' => '2026-01-01',
        ])->assertSessionHasErrors('account_id');

        $this->actingAs($user)->delete(route('recurrences.destroy', $foreign))->assertForbidden();
        $this->actingAs($user)->post(route('recurrences.confirm', $foreign), ['due_on' => '2026-01-15'])->assertForbidden();
    }

    public function test_confirming_a_due_date_registers_a_linked_transaction_with_the_real_amount()
    {
        $user = User::factory()->create();
        $recurrence = Recurrence::factory()->for(Account::factory()->for($user))->create([
            'kind' => RecurrenceKind::Income, 'amount' => 137175, 'starts_on' => '2026-01-26',
        ]);

        $this->actingAs($user)
            ->post(route('recurrences.confirm', $recurrence), ['due_on' => '2026-11-26', 'amount' => '1678.43', 'date' => '2026-11-25'])
            ->assertRedirect();

        $transaction = Transaction::sole();
        $this->assertSame(167843, $transaction->amount);
        $this->assertSame('2026-11-25', $transaction->date->toDateString());
        $this->assertSame('2026-11-26', $transaction->due_on?->toDateString());
        $this->assertSame($recurrence->id, $transaction->recurrence_id);

        $this->actingAs($user)
            ->post(route('recurrences.confirm', $recurrence), ['due_on' => '2026-11-26'])
            ->assertSessionHasErrors('due_on');
        $this->actingAs($user)
            ->post(route('recurrences.confirm', $recurrence), ['due_on' => '2026-11-27'])
            ->assertSessionHasErrors('due_on');
    }

    public function test_the_month_is_measured_against_what_is_expected()
    {
        $this->travelTo('2026-11-20');
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['currency' => 'EUR']);
        $salary = Recurrence::factory()->for($account)->create(['kind' => RecurrenceKind::Income, 'amount' => 200000, 'starts_on' => '2026-01-26']);
        $spotify = Recurrence::factory()->for($account)->create(['kind' => RecurrenceKind::Subscription, 'amount' => 2099, 'starts_on' => '2026-01-12']);
        Recurrence::factory()->for($account)->create(['kind' => RecurrenceKind::Bill, 'amount' => 5000, 'starts_on' => '2026-01-28']);

        // Spotify was paid (a bit more than planned), the salary and the bill are still to come.
        Transaction::factory()->for($account)->create(['recurrence_id' => $spotify->id, 'due_on' => '2026-11-12', 'date' => '2026-11-12', 'amount' => -2199]);
        Transaction::factory()->for($account)->create(['date' => '2026-11-05', 'amount' => -10000]);
        Transaction::factory()->for($account)->create(['date' => '2026-11-07', 'amount' => 3000]);

        $this->actingAs($user)
            ->get(route('transactions.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('month', '2026-11')
                ->has('occurrences', 3)
                ->where('occurrences.0.description', $spotify->description)
                ->where('occurrences.0.status', 'paid')
                ->where('occurrences.0.amount', -2199)
                ->where('occurrences.1.status', 'upcoming')
                ->where('summary.0.income_expected', 203000)
                ->where('summary.0.income_received', 3000)
                ->where('summary.0.commitments', 7199)
                ->where('summary.0.commitments_paid', 2199)
                ->where('summary.0.spent', 12199)
                // 2030.00 expected in, 121.99 already out, 50.00 bill still to come.
                ->where('summary.0.projected', 203000 - 12199 - 5000)
                ->has('recurrences', 3));

        $this->assertNotNull($salary);
    }

    public function test_a_skipped_due_date_stops_counting_until_restored()
    {
        $this->travelTo('2026-11-20');
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['currency' => 'EUR']);
        Recurrence::factory()->for($account)->create(['kind' => RecurrenceKind::Income, 'amount' => 200000, 'starts_on' => '2026-01-26']);
        $gym = Recurrence::factory()->for($account)->create(['kind' => RecurrenceKind::Subscription, 'amount' => 4200, 'starts_on' => '2026-01-02']);

        $this->actingAs($user)->post(route('recurrences.skip', $gym), ['due_on' => '2026-11-02'])->assertRedirect();
        $this->assertSame(['2026-11-02'], $gym->fresh()->skipped);

        $this->actingAs($user)
            ->get(route('transactions.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('occurrences.0.status', 'skipped')
                ->where('occurrences.0.amount', 0)
                ->where('summary.0.commitments', 0)
                ->where('summary.0.projected', 200000));

        $this->actingAs($user)->delete(route('recurrences.restore', $gym), ['due_on' => '2026-11-02'])->assertRedirect();
        $this->assertNull($gym->fresh()->skipped);

        $this->actingAs($user)
            ->get(route('transactions.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('occurrences.0.status', 'overdue')
                ->where('summary.0.projected', 200000 - 4200));
    }

    public function test_paid_or_invalid_due_dates_cannot_be_skipped_and_paying_clears_a_skip()
    {
        $user = User::factory()->create();
        $recurrence = Recurrence::factory()->for(Account::factory()->for($user))->create(['starts_on' => '2026-01-15']);

        $this->actingAs($user)->post(route('recurrences.skip', $recurrence), ['due_on' => '2026-11-16'])->assertSessionHasErrors('due_on');

        $this->actingAs($user)->post(route('recurrences.skip', $recurrence), ['due_on' => '2026-11-15']);
        $this->actingAs($user)->post(route('recurrences.confirm', $recurrence), ['due_on' => '2026-11-15'])->assertRedirect();
        $this->assertNull($recurrence->fresh()->skipped);

        $this->actingAs($user)->post(route('recurrences.skip', $recurrence), ['due_on' => '2026-11-15'])->assertSessionHasErrors('due_on');
    }

    public function test_users_cannot_skip_or_restore_someone_elses_due_dates()
    {
        $foreign = Recurrence::factory()->create(['starts_on' => '2026-01-15']);
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('recurrences.skip', $foreign), ['due_on' => '2026-11-15'])->assertForbidden();
        $this->actingAs($user)->delete(route('recurrences.restore', $foreign), ['due_on' => '2026-11-15'])->assertForbidden();
    }
}
