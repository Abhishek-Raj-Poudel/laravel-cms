<?php

namespace App\Policies;

use App\Models\MediaCollection;
use App\Models\User;

class MediaCollectionPolicy
{
    public function create(User $user): bool
    {
        return $user->hasPermission('media.folders.manage');
    }

    public function update(User $user, MediaCollection $collection): bool
    {
        return $user->hasPermission('media.folders.manage');
    }

    public function delete(User $user, MediaCollection $collection): bool
    {
        return $user->hasPermission('media.folders.manage');
    }
}
