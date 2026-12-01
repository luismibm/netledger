<?php

namespace App\Policies;

use App\Models\Position;
use App\Models\User;

class PositionPolicy
{
    /**
     * A position belongs to whoever owns its account.
     */
    public function manage(User $user, Position $position): bool
    {
        return $position->account->user_id === $user->id;
    }
}
