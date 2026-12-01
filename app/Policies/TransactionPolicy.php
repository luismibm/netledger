<?php

namespace App\Policies;

use App\Models\Transaction;
use App\Models\User;

class TransactionPolicy
{
    /**
     * Only its owner can see, change or delete it.
     */
    public function manage(User $user, Transaction $model): bool
    {
        return $model->user_id === $user->id;
    }
}
