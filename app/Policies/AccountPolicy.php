<?php

namespace App\Policies;

use App\Models\Account;
use App\Models\User;

class AccountPolicy
{
    /**
     * Only its owner can see, change or delete it.
     */
    public function manage(User $user, Account $model): bool
    {
        return $model->user_id === $user->id;
    }
}
