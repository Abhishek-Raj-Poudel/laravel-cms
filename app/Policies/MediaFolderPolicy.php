<?php

namespace App\Policies;

use App\Models\MediaFolder;
use App\Models\User;

class MediaFolderPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('media.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('media.folders.manage');
    }

    public function update(User $user, MediaFolder $folder): bool
    {
        return $user->hasPermission('media.folders.manage');
    }

    public function delete(User $user, MediaFolder $folder): bool
    {
        return $user->hasPermission('media.folders.manage');
    }
}
