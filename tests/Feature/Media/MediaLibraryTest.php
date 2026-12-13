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

it('returns a paginated JSON payload for the media picker', function () {
    $user = userWithRole('editor');
    Media::factory()->count(3)->create();

    $this->actingAs($user)
        ->getJson(route('media.browse'))
        ->assertOk()
        ->assertJsonStructure([
            'data' => [['id', 'display_name', 'thumb_url', 'url']],
            'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            'links',
            'folders',
            'limits' => ['max_upload_mb', 'allowed_extensions'],
        ])
        ->assertJsonPath('meta.total', 3);
});
