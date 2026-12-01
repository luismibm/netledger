<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Position;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;
use Tests\Unit\Integrations\Indexa\PositionsCsvTest;
use Tests\Unit\Integrations\Indexa\ValuationCsvTest;

class InvestmentTest extends TestCase
{
    use RefreshDatabase;

    private function export(string $name = 'Posiciones_V2P6N3FT_2026-12-01.csv'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, PositionsCsvTest::EXPORT);
    }

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get(route('investments.index'))->assertRedirect(route('login'));
    }

    public function test_importing_an_export_replaces_the_accounts_positions()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        Position::factory()->for($account)->create(['isin' => 'IE0000000001']);

        $this->actingAs($user)
            ->post(route('investments.import'), ['account_id' => $account->id, 'file' => $this->export()])
            ->assertRedirect(route('investments.index'));

        $this->assertDatabaseMissing('positions', ['isin' => 'IE0000000001']);
        $this->assertDatabaseCount('positions', 2);
        $this->assertDatabaseHas('positions', [
            'account_id' => $account->id,
            'isin' => 'IE00BFPM9V94',
            'value' => 1026252,
            'as_of' => '2026-12-01',
        ]);
    }

    public function test_the_snapshot_date_falls_back_to_today_when_the_filename_has_none()
    {
        $this->travelTo('2026-12-05');
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        $this->actingAs($user)
            ->post(route('investments.import'), ['account_id' => $account->id, 'file' => $this->export('positions.csv')]);

        $this->assertDatabaseHas('positions', ['isin' => 'IE00BFPM9V94', 'as_of' => '2026-12-05']);
    }

    public function test_a_file_that_is_not_an_export_is_rejected_without_touching_positions()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        Position::factory()->for($account)->create();

        $this->actingAs($user)
            ->post(route('investments.import'), [
                'account_id' => $account->id,
                'file' => UploadedFile::fake()->createWithContent('movements.csv', "Fecha;Importe\n2026-11-01;-1,20"),
            ])
            ->assertSessionHasErrors('file');

        $this->assertDatabaseCount('positions', 1);
    }

    public function test_users_cannot_import_into_someone_elses_account()
    {
        $account = Account::factory()->create();

        $this->actingAs(User::factory()->create())
            ->post(route('investments.import'), ['account_id' => $account->id, 'file' => $this->export()])
            ->assertSessionHasErrors('account_id');

        $this->assertDatabaseCount('positions', 0);
    }

    public function test_the_index_shows_value_contributions_and_positions_by_weight()
    {
        $user = User::factory()->create();
        $indexa = Account::factory()->for($user)->create(['opening_balance' => 0]);
        Transaction::factory()->for($indexa)->create(['amount' => 1000000]);
        Position::factory()->for($indexa)->create(['value' => 300000, 'as_of' => '2026-11-30']);
        Position::factory()->for($indexa)->create(['value' => 800000, 'as_of' => '2026-11-30']);
        Account::factory()->for($user)->create();
        Position::factory()->create();

        $this->actingAs($user)
            ->get(route('investments.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('investments/index')
                ->has('investments', 1)
                ->where('investments.0.id', $indexa->id)
                ->where('investments.0.value', 1100000)
                ->where('investments.0.contributed', 1000000)
                ->where('investments.0.as_of', '2026-11-30')
                ->has('investments.0.positions', 2)
                ->where('investments.0.positions.0.value', 800000)
                ->has('accounts', 2));
    }

    public function test_importing_a_value_history_replaces_the_accounts_history()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $account->valuations()->create(['date' => '2020-01-01', 'value' => 1, 'contributed' => 1, 'gain' => 0, 'index' => 100]);

        $this->actingAs($user)
            ->post(route('investments.import'), [
                'account_id' => $account->id,
                'file' => UploadedFile::fake()->createWithContent('Valor_V2P6N3FT_2026-12-01.csv', ValuationCsvTest::EXPORT),
            ])
            ->assertRedirect(route('investments.index'));

        $this->assertDatabaseMissing('valuations', ['date' => '2020-01-01']);
        $this->assertDatabaseCount('valuations', 3);
        $this->assertDatabaseCount('positions', 0);
        $this->assertDatabaseHas('valuations', ['account_id' => $account->id, 'date' => '2026-11-30', 'value' => 2338197, 'contributed' => 2139205]);
    }

    public function test_contributions_come_from_the_history_when_there_is_one()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create(['opening_balance' => 0]);
        Position::factory()->for($account)->create(['value' => 2338197]);
        $account->valuations()->createMany([
            ['date' => '2026-11-29', 'value' => 2298377, 'contributed' => 2139205, 'gain' => 159191, 'index' => '130.39'],
            ['date' => '2026-11-30', 'value' => 2338197, 'contributed' => 2139205, 'gain' => 199011, 'index' => '132.65'],
        ]);

        $this->actingAs($user)
            ->get(route('investments.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('investments.0.contributed', 2139205)
                ->has('investments.0.history', 2)
                ->where('investments.0.history.1.gain', 199011)
                ->where('investments.0.history.1.date', '2026-11-30')
                ->where('investments.0.history.1.index', '132.6500'));
    }

    public function test_reimporting_positions_keeps_the_cost_entered_for_each_fund()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        Position::factory()->for($account)->create(['isin' => 'IE00BFPM9V94', 'cost' => 900000]);
        Position::factory()->for($account)->create(['isin' => 'IE0000000001', 'cost' => 5000]);

        $this->actingAs($user)
            ->post(route('investments.import'), ['account_id' => $account->id, 'file' => $this->export()]);

        $this->assertDatabaseHas('positions', ['isin' => 'IE00BFPM9V94', 'cost' => 900000, 'value' => 1026252]);
        $this->assertDatabaseHas('positions', ['isin' => 'IE00BFPM9P35', 'cost' => null]);
        $this->assertDatabaseMissing('positions', ['isin' => 'IE0000000001']);
    }

    public function test_users_can_set_and_clear_the_cost_of_their_positions()
    {
        $user = User::factory()->create();
        $position = Position::factory()->for(Account::factory()->for($user))->create(['cost' => null]);

        $this->actingAs($user)->patch(route('positions.update', $position), ['cost' => '1234.56'])->assertRedirect();
        $this->assertSame(123456, $position->fresh()->cost);

        $this->actingAs($user)->patch(route('positions.update', $position), ['cost' => ''])->assertRedirect();
        $this->assertNull($position->fresh()->cost);

        $this->actingAs($user)->patch(route('positions.update', $position), ['cost' => '-5'])->assertSessionHasErrors('cost');
    }

    public function test_users_cannot_set_the_cost_of_someone_elses_position()
    {
        $position = Position::factory()->create(['cost' => 100]);

        $this->actingAs(User::factory()->create())
            ->patch(route('positions.update', $position), ['cost' => '1'])
            ->assertForbidden();

        $this->assertSame(100, $position->fresh()->cost);
    }

    public function test_the_index_includes_each_positions_cost()
    {
        $user = User::factory()->create();
        Position::factory()->for(Account::factory()->for($user))->create(['value' => 120000, 'cost' => 100000]);

        $this->actingAs($user)
            ->get(route('investments.index'))
            ->assertInertia(fn (Assert $page) => $page->where('investments.0.positions.0.cost', 100000));
    }

    public function test_lots_are_valued_at_todays_price_and_make_up_the_positions_cost()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        Position::factory()->for($account)->create(['isin' => 'IE00BFPM9V94', 'units' => '3', 'price' => '100.5', 'value' => 30150, 'cost' => 1]);
        $account->lots()->createMany([
            ['isin' => 'IE00BFPM9V94', 'date' => '2024-03-27', 'units' => '2', 'cost' => 15000],
            ['isin' => 'IE00BFPM9V94', 'date' => '2024-03-07', 'units' => '1', 'cost' => 9000],
            ['isin' => 'IE0000000001', 'date' => '2024-03-07', 'units' => '1', 'cost' => 1],
        ]);

        $this->actingAs($user)
            ->get(route('investments.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('investments.0.positions.0.cost', 24000)
                ->has('investments.0.positions.0.lots', 2)
                ->where('investments.0.positions.0.lots.0.date', '2024-03-07')
                ->where('investments.0.positions.0.lots.0.value', 10050)
                ->where('investments.0.positions.0.lots.1.value', 20100));
    }

    public function test_an_account_with_positions_is_worth_its_market_value_on_the_dashboard()
    {
        $user = User::factory()->create();
        $indexa = Account::factory()->for($user)->create(['currency' => 'EUR', 'opening_balance' => 0]);
        $savings = Account::factory()->for($user)->create(['currency' => 'EUR', 'opening_balance' => 50000]);
        Transaction::factory()->for($indexa)->create(['amount' => 100000, 'date' => '2026-10-01']);
        Position::factory()->for($indexa)->create(['value' => 120000]);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.0.balance', 170000)
                ->where('accounts', fn ($accounts) => collect($accounts)->firstWhere('id', $indexa->id)['balance'] === 120000
                    && collect($accounts)->firstWhere('id', $savings->id)['balance'] === 50000)
                // The ledger's running balance ignores market gains: 100000 + 50000.
                ->where('recent.0.balance_after', 150000));
    }
}
