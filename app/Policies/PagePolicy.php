<?php

namespace App\Policies;

use App\Models\Page;
use App\Models\User;

class PagePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('pages.view');
    }

    public function view(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('pages.create');
    }

    public function update(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.update')
            || ($user->hasPermission('pages.update.own') && $page->created_by === $user->id);
    }

    public function delete(User $user, Page $page): bool
    {
        return $user->hasPermission('pages.delete')
            || ($user->hasPermission('pages.delete.own') && $page->created_by === $user->id);
    }

    public function publish(User $user): bool
    {
        return $user->hasPermission('pages.publish');
    }
}
