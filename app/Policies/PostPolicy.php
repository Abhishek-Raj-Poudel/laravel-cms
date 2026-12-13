<?php

namespace App\Policies;

use App\Models\Post;
use App\Models\User;

class PostPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('posts.view');
    }

    public function view(User $user, Post $post): bool
    {
        return $user->hasPermission('posts.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('posts.create');
    }

    public function update(User $user, Post $post): bool
    {
        return $user->hasPermission('posts.update')
            || ($user->hasPermission('posts.update.own') && $post->created_by === $user->id);
    }

    public function delete(User $user, Post $post): bool
    {
        return $user->hasPermission('posts.delete')
            || ($user->hasPermission('posts.delete.own') && $post->created_by === $user->id);
    }

    public function publish(User $user): bool
    {
        return $user->hasPermission('posts.publish');
    }
}
