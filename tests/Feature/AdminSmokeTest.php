<?php

use App\Models\Category;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\Tag;

it('renders every administrator screen without errors', function () {
    $admin = userWithRole('administrator');

    $media = Media::factory()->create(['uploaded_by' => $admin->id]);
    $page = Page::factory()->create(['created_by' => $admin->id]);
    $post = Post::factory()->create([
        'created_by' => $admin->id,
        'author_id' => $admin->id,
        'category_id' => Category::factory()->create()->id,
    ]);
    $post->tags()->attach(Tag::factory()->create());

    $routes = [
        'dashboard',
        'pages.index',
        'pages.create',
        'pages.edit',
        'pages.preview',
        'posts.index',
        'posts.create',
        'posts.edit',
        'posts.preview',
        'media.index',
        'categories.index',
        'tags.index',
        'settings.general.edit',
        'settings.media.edit',
        'settings.users.index',
        'settings.roles.index',
        'profile.edit',
    ];

    $parameters = [
        'pages.edit' => $page,
        'pages.preview' => $page,
        'posts.edit' => $post,
        'posts.preview' => $post,
    ];

    foreach ($routes as $route) {
        $this->actingAs($admin)
            ->get(route($route, $parameters[$route] ?? []))
            ->assertOk();
    }

    $this->actingAs($admin)
        ->get(route('media.browse'))
        ->assertOk()
        ->assertJsonStructure(['data', 'meta', 'links', 'folders', 'limits']);
});
