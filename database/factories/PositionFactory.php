<?php

namespace Database\Factories;

use App\Models\Account;
use App\Models\Position;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Position> */
class PositionFactory extends Factory
{
    public function definition(): array
    {
        $units = fake()->randomFloat(5, 1, 50);
        $price = fake()->randomFloat(5, 50, 600);

        return [
            'account_id' => Account::factory(),
            'name' => 'Vanguard '.ucfirst(fake()->word()).' Stock Index Euro - Institutional Plus',
            'isin' => 'IE'.fake()->unique()->numerify('##########'),
            'units' => $units,
            'price' => $price,
            'value' => (int) round($units * $price * 100),
            'as_of' => now()->toDateString(),
        ];
    }
}
