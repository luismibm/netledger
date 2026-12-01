<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A user's own label for money: "Supermercado", "Suscripciones"... Data, not a fixed list.
 */
#[Fillable(['user_id', 'name', 'color'])]
class Category extends Model
{
    use HasUuids;

    /**
     * The user's category with this name, ignoring case and surrounding spaces, or a new one.
     * Empty names mean no category.
     */
    public static function named(User $user, ?string $name): ?self
    {
        $name = trim(preg_replace('/\s+/', ' ', (string) $name) ?? '');

        if ($name === '') {
            return null;
        }

        return $user->categories()->whereRaw('lower(trim(name)) = ?', [mb_strtolower($name)])->first()
            ?? $user->categories()->create(['name' => $name]);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<Transaction, $this> */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }
}
