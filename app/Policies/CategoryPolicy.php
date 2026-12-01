<?php

namespace App\Policies;

use App\Models\Category;
use App\Models\User;

class CategoryPolicy
{
    /**
     * Only its owner can rename or delete it.
     */
    public function manage(User $user, Category $category): bool
    {
        return $category->user_id === $user->id;
    }
}
