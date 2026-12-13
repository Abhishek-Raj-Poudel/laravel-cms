<?php

use App\Models\Page;

it('forbids guests from viewing pages', function () {
    $this->get(route('pages.index'))->assertRedirect(route('login'));
});

it('lets an editor create and publish a page', function () {
    $user = userWithRole('editor');

    $response = $this->actingAs($user)->post(route('pages.store'), [
        'title' => 'About us',
        'slug' => 'about-us',
        'template' => 'default',
        'content' => '<p>Hello <strong>world</strong>.</p>',
        'status' => 'published',
        'published_at' => null,
        'seo_title' => 'About',
        'seo_description' => 'About our company',
    ]);

    $page = Page::query()->firstOrFail();

    $response->assertRedirect(route('pages.edit', $page));
    expect($page->status->value)->toBe('published')
        ->and($page->created_by)->toBe($user->id)
        ->and($page->published_at)->not->toBeNull()
        ->and($page->content)->toContain('<strong>world</strong>');
});

it('prevents an author from publishing a page', function () {
    $author = userWithRole('author');

    $response = $this->actingAs($author)->post(route('pages.store'), [
        'title' => 'Draft page',
        'template' => 'default',
        'content' => '<p>Draft</p>',
        'status' => 'published',
    ]);

    $response->assertForbidden();
    expect(Page::query()->count())->toBe(0);
});

it('lets an author save a draft but not edit someone else page', function () {
    $author = userWithRole('author');
    $editor = userWithRole('editor');

    $this->actingAs($author)->post(route('pages.store'), [
        'title' => 'Author page',
        'template' => 'default',
        'content' => '<p>Draft</p>',
        'status' => 'draft',
    ])->assertRedirect();

    $page = Page::query()->firstOrFail();
    expect($page->created_by)->toBe($author->id);

    $this->actingAs($author)
        ->get(route('pages.edit', $page))
        ->assertOk();

    $foreign = Page::factory()->create([
        'created_by' => $editor->id,
        'status' => 'draft',
    ]);

    $this->actingAs($author)
        ->get(route('pages.edit', $foreign))
        ->assertForbidden();
});

it('renders a page preview for permitted users', function () {
    $editor = userWithRole('editor');
    $page = Page::factory()->create([
        'created_by' => $editor->id,
        'title' => 'Preview me',
        'content' => '<p>Preview body</p>',
    ]);

    $this->actingAs($editor)
        ->get(route('pages.preview', $page))
        ->assertOk()
        ->assertInertia(fn ($assert) => $assert
            ->component('preview')
            ->where('content.title', 'Preview me')
            ->where('content.html', '<p>Preview body</p>'));
});
