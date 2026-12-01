<?php

namespace Database\Factories;

use App\Enums\Cadence;
use App\Enums\RecurrenceKind;
use App\Models\Account;
use App\Models\Recurrence;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Recurrence> */
class RecurrenceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'account_id' => Account::factory(),
            'user_id' => fn (array $attributes) => Account::query()->whereKey($attributes['account_id'])->value('user_id'),
            'kind' => RecurrenceKind::Subscription,
            'description' => fake()->randomElement(['Spotify', 'iCloud', 'Gym', 'Netflix']),
            'amount' => fake()->numberBetween(299, 4999),
            'cadence' => Cadence::Monthly,
            'starts_on' => '2026-01-15',
        ];
    }
}
