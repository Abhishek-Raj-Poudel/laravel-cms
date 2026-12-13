<?php

namespace App\Policies;

use App\Models\Category;
use App\Models\Tag;
use App\Models\User;

class TaxonomyPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('posts.view') || $user->hasPermission('taxonomy.manage');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('taxonomy.manage');
    }

    public function update(User $user, Category|Tag $model): bool
    {
        return $user->hasPermission('taxonomy.manage');
    }

    public function delete(User $user, Category|Tag $model): bool
    {
        return $user->hasPermission('taxonomy.manage');
    }
}
