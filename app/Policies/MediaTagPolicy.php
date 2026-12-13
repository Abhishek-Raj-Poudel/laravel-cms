<?php

namespace App\Policies;

use App\Models\MediaTag;
use App\Models\User;

class MediaTagPolicy
{
    public function create(User $user): bool
    {
        return $user->hasPermission('media.folders.manage');
    }

    public function update(User $user, MediaTag $tag): bool
    {
        return $user->hasPermission('media.folders.manage');
    }

    public function delete(User $user, MediaTag $tag): bool
    {
        return $user->hasPermission('media.folders.manage');
    }
}
