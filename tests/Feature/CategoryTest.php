<?php

namespace Tests\Feature;

use App\Enums\RecurrenceKind;
use App\Models\Account;
use App\Models\Category;
use App\Models\Recurrence;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_typing_a_category_creates_it_once_per_user_ignoring_case()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $post = fn (string $category) => $this->actingAs($user)->post(route('transactions.store'), [
            'account_id' => $account->id, 'kind' => 'expense', 'amount' => '5', 'date' => '2026-11-02',
            'description' => 'Mercadona', 'category' => $category,
        ]);

        $post('Supermercado');
        $post(' supermercado ');

        $this->assertSame(['Supermercado'], $user->categories()->pluck('name')->all());
        $this->assertSame(2, $user->categories()->sole()->transactions()->count());

        // Another user's "Supermercado" is a different category.
        $other = User::factory()->create();
        $this->assertNotSame($user->categories()->sole()->id, Category::named($other, 'Supermercado')?->id);
    }

    public function test_a_paid_due_date_takes_its_recurrences_category()
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();

        $this->actingAs($user)->post(route('recurrences.store'), [
            'account_id' => $account->id, 'kind' => 'subscription', 'description' => 'Spotify', 'amount' => '20.99',
            'cadence' => 'monthly', 'starts_on' => '2026-01-12', 'category' => 'Suscripciones',
        ]);
        $recurrence = Recurrence::sole();

        $this->actingAs($user)->post(route('recurrences.confirm', $recurrence), ['due_on' => '2026-11-12']);

        $this->assertSame('Suscripciones', Transaction::sole()->category?->name);
    }

    public function test_the_month_shows_spending_by_category_without_transfers()
    {
        $this->travelTo('2026-11-20');
        $user = User::factory()->create();
        [$account, $savings] = Account::factory()->for($user)->count(2)->create(['currency' => 'EUR']);
        $food = Category::named($user, 'Supermercado');
        Transaction::factory()->for($account)->create(['amount' => -3000, 'date' => '2026-11-02', 'category_id' => $food?->id]);
        Transaction::factory()->for($account)->create(['amount' => -1000, 'date' => '2026-11-03', 'category_id' => $food?->id]);
        Transaction::factory()->for($account)->create(['amount' => -500, 'date' => '2026-11-04']);
        $this->actingAs($user)->post(route('transactions.store'), [
            'kind' => 'transfer', 'account_id' => $account->id, 'to_account_id' => $savings->id,
            'amount' => '100', 'date' => '2026-11-05', 'description' => 'Ahorro',
        ]);

        $this->actingAs($user)->get(route('transactions.index'))->assertInertia(fn (Assert $page) => $page
            ->has('spending', 2)
            ->where('spending.0.name', 'Supermercado')
            ->where('spending.0.spent', 4000)
            ->where('spending.1.name', null)
            ->where('spending.1.spent', 500)
            ->has('categories', 1));
    }

    public function test_deleting_a_category_leaves_its_transactions_uncategorised()
    {
        $user = User::factory()->create();
        $category = Category::named($user, 'Ocio');
        $transaction = Transaction::factory()->for(Account::factory()->for($user))->create(['category_id' => $category?->id]);

        $this->actingAs(User::factory()->create())->delete(route('categories.destroy', $category))->assertForbidden();
        $this->actingAs($user)->delete(route('categories.destroy', $category))->assertRedirect();

        $this->assertNull($transaction->fresh()->category_id);
    }

    public function test_renaming_cannot_collide_with_another_of_the_users_categories()
    {
        $user = User::factory()->create();
        Category::named($user, 'Ocio');
        $bars = Category::named($user, 'Bares');

        $this->actingAs($user)->put(route('categories.update', $bars), ['name' => 'ocio'])->assertSessionHasErrors('name');
        $this->actingAs($user)->put(route('categories.update', $bars), ['name' => 'Bares y restaurantes', 'color' => '#2b7a67'])->assertRedirect();

        $this->assertSame('Bares y restaurantes', $bars?->fresh()?->name);
        $this->assertNotNull(RecurrenceKind::Income);
    }
}
