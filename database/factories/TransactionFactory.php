<?php

namespace Database\Factories;

use App\Models\Account;
use App\Models\Transaction;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Transaction> */
class TransactionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'account_id' => Account::factory(),
            'user_id' => fn (array $attributes) => Account::query()->where('id', $attributes['account_id'])->value('user_id'),
            'amount' => fake()->numberBetween(-50_000, 50_000),
            'date' => fake()->dateTimeBetween('-3 months'),
            'description' => fake()->sentence(3),
        ];
    }
}
