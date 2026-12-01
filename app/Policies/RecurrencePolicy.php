<?php

namespace App\Policies;

use App\Models\Recurrence;
use App\Models\User;

class RecurrencePolicy
{
    /**
     * Only its owner can see, change or delete it.
     */
    public function manage(User $user, Recurrence $model): bool
    {
        return $model->user_id === $user->id;
    }
}
