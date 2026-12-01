<?php

namespace App\Models;

use Database\Factories\BankFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'country', 'bic', 'created_by'])]
class Bank extends Model
{
    /** @use HasFactory<BankFactory> */
    use HasFactory, HasUuids;

    /**
     * The catalog's bank with this name, ignoring case and surrounding spaces, or a new one.
     */
    public static function named(string $name, ?User $creator = null): self
    {
        $name = trim(preg_replace('/\s+/', ' ', $name) ?? $name);

        return self::query()->whereRaw('lower(trim(name)) = ?', [mb_strtolower($name)])->first()
            ?? self::create(['name' => $name, 'created_by' => $creator?->id]);
    }

    /**
     * Banks whose name contains the query, the ones that start with it first.
     *
     * @return Collection<int, self>
     */
    public static function search(string $query, int $limit = 8): Collection
    {
        $query = mb_strtolower(trim($query));
        $like = '%'.addcslashes($query, '%_\\').'%';

        return self::query()
            ->whereRaw('lower(name) like ?', [$like])
            ->orderByRaw('lower(name) like ? desc', [addcslashes($query, '%_\\').'%'])
            ->orderBy('name')
            ->limit($limit)
            ->get(['id', 'name', 'country']);
    }

    /** @return HasMany<Account, $this> */
    public function accounts(): HasMany
    {
        return $this->hasMany(Account::class);
    }
}
