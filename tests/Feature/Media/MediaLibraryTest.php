<?php

use App\Models\Media;
use App\Models\Page;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

it('forbids users without media permission from the library', function () {
    $user = userWithRole('editor');
    $user->role->permissions()->detach();

    $this->actingAs($user->fresh())
        ->get(route('media.index'))
        ->assertForbidden();
});

it('lets an editor upload an image and generates variants', function () {
    Storage::fake('public');

    $user = userWithRole('editor');

    $response = $this->actingAs($user)->postJson(route('media.store'), [
        'files' => [UploadedFile::fake()->image('photo.jpg', 1600, 1200)],
    ]);

    $response->assertOk();

    $media = Media::query()->firstOrFail();

    expect($media->mime_type)->toBe('image/jpeg')
        ->and($media->width)->toBe(1600)
        ->and($media->height)->toBe(1200)
        ->and($media->processed_at)->not->toBeNull()
        ->and($media->variants()->pluck('name')->all())
        ->toContain('thumb', 'medium');

    Storage::disk('public')->assertExists($media->path);
    Storage::disk('public')->assertExists("media/{$media->uuid}/thumb.webp");
});

it('rejects disallowed upload extensions', function () {
    Storage::fake('public');

    $user = userWithRole('editor');

    $this->actingAs($user)
        ->postJson(route('media.store'), [
            'files' => [UploadedFile::fake()->create('script.php', 10, 'application/x-php')],
        ])
        ->assertUnprocessable();

    expect(Media::query()->count())->toBe(0);
});

it('blocks deleting media that is used by content', function () {
    Storage::fake('public');

    $user = userWithRole('editor');

    $this->actingAs($user)->postJson(route('media.store'), [
        'files' => [UploadedFile::fake()->image('used.jpg', 800, 600)],
    ])->assertOk();

    $media = Media::query()->firstOrFail();

    $this->actingAs($user)->post(route('pages.store'), [
        'title' => 'Uses media',
        'template' => 'default',
        'content' => '<p><img src="'.$media->url().'" data-media-id="'.$media->id.'" alt="x"></p>',
        'status' => 'draft',
    ])->assertRedirect();

    expect(Page::query()->firstOrFail()->mediaUsages()->count())->toBe(1);

    $this->actingAs($user)
        ->deleteJson(route('media.destroy', $media))
        ->assertUnprocessable();

    expect(Media::query()->whereKey($media->id)->exists())->toBeTrue();
});

it('deletes unused media and its files', function () {
    Storage::fake('public');

    $user = userWithRole('editor');

    $this->actingAs($user)->postJson(route('media.store'), [
        'files' => [UploadedFile::fake()->image('unused.jpg', 800, 600)],
    ])->assertOk();

    $media = Media::query()->firstOrFail();

    $this->actingAs($user)
        ->deleteJson(route('media.destroy', $media))
        ->assertRedirect();

    expect(Media::query()->count())->toBe(0);
    Storage::disk('public')->assertMissing($media->path);
});

it('manages media folders, tags and collections', function () {
    $user = userWithRole('editor');

    $this->actingAs($user)
        ->post(route('media.folders.store'), ['name' => 'Marketing'])
        ->assertRedirect();

    $folder = \App\Models\MediaFolder::query()->firstOrFail();

    $this->actingAs($user)
        ->post(route('media.tags.store'), ['name' => 'Hero'])
        ->assertRedirect();

    $tag = \App\Models\MediaTag::query()->firstOrFail();

    $this->actingAs($user)
        ->post(route('media.collections.store'), ['name' => 'Campaign'])
        ->assertRedirect();

    $collection = \App\Models\MediaCollection::query()->firstOrFail();

    $this->actingAs($user)
        ->patch(route('media.folders.update', $folder), ['name' => 'Marketing 2026'])
        ->assertRedirect();

    $this->actingAs($user)
        ->patch(route('media.tags.update', $tag), ['name' => 'Hero image'])
        ->assertRedirect();

    $this->actingAs($user)
        ->patch(route('media.collections.update', $collection), ['name' => 'Campaign 2026'])
        ->assertRedirect();

    expect($folder->fresh()->name)->toBe('Marketing 2026')
        ->and($tag->fresh()->name)->toBe('Hero image')
        ->and($collection->fresh()->name)->toBe('Campaign 2026');

    $this->actingAs($user)
        ->delete(route('media.folders.destroy', $folder))
        ->assertRedirect();

    $this->actingAs($user)
        ->delete(route('media.tags.destroy', $tag))
        ->assertRedirect();

    $this->actingAs($user)
        ->delete(route('media.collections.destroy', $collection))
        ->assertRedirect();

    expect(\App\Models\MediaFolder::query()->count())->toBe(0)
        ->and(\App\Models\MediaTag::query()->count())->toBe(0)
        ->and(\App\Models\MediaCollection::query()->count())->toBe(0);
});

it('returns a paginated JSON payload for the media picker', function () {
    $user = userWithRole('editor');
    Media::factory()->count(3)->create();

    $this->actingAs($user)
        ->getJson(route('media.browse'))
        ->assertOk()
        ->assertJsonStructure([
            'data' => [['id', 'display_name', 'path', 'thumb_url', 'url']],
            'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            'links',
            'folders',
            'limits' => ['max_upload_mb', 'allowed_extensions'],
        ])
        ->assertJsonPath('meta.total', 3);
});

it('filters media by upload date range', function () {
    $user = userWithRole('editor');

    $older = Media::factory()->create([
        'display_name' => 'Old Asset',
        'created_at' => now()->subDays(10),
    ]);
    $recent = Media::factory()->create([
        'display_name' => 'Recent Asset',
        'created_at' => now()->subDays(2),
    ]);

    $this->actingAs($user)
        ->getJson(route('media.browse', [
            'from' => now()->subDays(5)->toDateString(),
            'to' => now()->toDateString(),
        ]))
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $recent->id);
});
