<?php

use App\Models\Category;
use App\Models\Post;
use App\Models\Tag;

it('lets an editor create a published post with taxonomy', function () {
    $editor = userWithRole('editor');
    $category = Category::factory()->create(['name' => 'News']);
    $tag = Tag::factory()->create(['name' => 'Laravel']);

    $response = $this->actingAs($editor)->post(route('posts.store'), [
        'title' => 'Shipping phase one',
        'content' => '<p>Hello <script>alert(1)</script><strong>world</strong>.</p>',
        'status' => 'published',
        'category_id' => $category->id,
        'tags' => [$tag->id],
    ]);

    $post = Post::query()->firstOrFail();

    $response->assertRedirect(route('posts.edit', $post));

    expect($post->status->value)->toBe('published')
        ->and($post->author_id)->toBe($editor->id)
        ->and($post->created_by)->toBe($editor->id)
        ->and($post->published_at)->not->toBeNull()
        ->and($post->content)->toContain('<strong>world</strong>')
        ->and($post->content)->not->toContain('<script>')
        ->and($post->excerpt)->not->toBeNull()
        ->and($post->category_id)->toBe($category->id)
        ->and($post->tags->pluck('id')->all())->toBe([$tag->id]);
});

it('prevents an author from publishing a post', function () {
    $author = userWithRole('author');

    $this->actingAs($author)->post(route('posts.store'), [
        'title' => 'Author post',
        'content' => '<p>Draft</p>',
        'status' => 'published',
    ])->assertForbidden();

    expect(Post::query()->count())->toBe(0);
});

it('lets an author save a draft but not edit someone else post', function () {
    $author = userWithRole('author');
    $editor = userWithRole('editor');

    $this->actingAs($author)->post(route('posts.store'), [
        'title' => 'Author draft',
        'content' => '<p>Draft</p>',
        'status' => 'draft',
    ])->assertRedirect();

    $post = Post::query()->firstOrFail();

    $this->actingAs($author)
        ->get(route('posts.edit', $post))
        ->assertOk();

    $foreign = Post::factory()->create(['created_by' => $editor->id]);

    $this->actingAs($author)
        ->get(route('posts.edit', $foreign))
        ->assertForbidden();
});

it('publishes and unpublishes a post through the status endpoint', function () {
    $editor = userWithRole('editor');
    $post = Post::factory()->create([
        'status' => 'draft',
        'created_by' => $editor->id,
        'author_id' => $editor->id,
    ]);

    $this->actingAs($editor)
        ->patch(route('posts.status', $post), ['status' => 'published'])
        ->assertRedirect();

    expect($post->fresh()->status->value)->toBe('published')
        ->and($post->fresh()->published_at)->not->toBeNull();

    $this->actingAs($editor)
        ->patch(route('posts.status', $post), ['status' => 'draft'])
        ->assertRedirect();

    expect($post->fresh()->status->value)->toBe('draft')
        ->and($post->fresh()->published_at)->toBeNull();
});

it('schedules a future published post', function () {
    $editor = userWithRole('editor');
    $future = now()->addWeek();

    $this->actingAs($editor)->post(route('posts.store'), [
        'title' => 'Scheduled post',
        'content' => '<p>Later</p>',
        'status' => 'published',
        'published_at' => $future->toDateTimeString(),
    ])->assertRedirect();

    $post = Post::query()->firstOrFail();

    expect($post->isScheduled())->toBeTrue()
        ->and($post->effectiveStatus())->toBe('scheduled')
        ->and(Post::query()->published()->count())->toBe(0);
});

it('renders a post preview for permitted users', function () {
    $editor = userWithRole('editor');
    $post = Post::factory()->create([
        'created_by' => $editor->id,
        'title' => 'Preview post',
        'content' => '<p>Preview body</p>',
    ]);

    $this->actingAs($editor)
        ->get(route('posts.preview', $post))
        ->assertOk()
        ->assertInertia(fn ($assert) => $assert
            ->component('preview')
            ->where('content.type', 'post')
            ->where('content.title', 'Preview post')
            ->where('content.html', '<p>Preview body</p>'));
});
