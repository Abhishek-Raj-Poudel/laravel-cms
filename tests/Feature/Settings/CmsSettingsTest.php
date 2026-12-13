<?php

use App\Models\Category;
use App\Models\Media;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

it('tracks media used by branding settings', function () {
    Storage::fake('public');

    $admin = userWithRole('administrator');
    $logo = Media::factory()->create(['uploaded_by' => $admin->id]);
    $favicon = Media::factory()->create(['uploaded_by' => $admin->id]);

    $payload = [
        'site_name' => 'My CMS',
        'site_tagline' => null,
        'contact_email' => null,
        'logo_media_id' => $logo->id,
        'favicon_media_id' => $favicon->id,
        'posts_per_page' => 12,
        'default_seo_title' => null,
        'default_seo_description' => null,
    ];

    $this->actingAs($admin)
        ->patch(route('settings.general.update'), $payload)
        ->assertRedirect();

    expect($logo->usages()->count())->toBe(1)
        ->and($favicon->usages()->count())->toBe(1);

    $this->actingAs($admin)
        ->delete(route('media.destroy', $logo))
        ->assertSessionHasErrors('media');

    expect(Media::query()->whereKey($logo->id)->exists())->toBeTrue();

    $this->actingAs($admin)
        ->patch(route('settings.general.update'), [
            ...$payload,
            'logo_media_id' => null,
            'favicon_media_id' => null,
        ])
        ->assertRedirect();

    expect($logo->usages()->count())->toBe(0)
        ->and($favicon->usages()->count())->toBe(0);
});

it('forbids non administrators from cms settings', function () {
    $editor = userWithRole('editor');

    $this->actingAs($editor)
        ->get(route('settings.general.edit'))
        ->assertForbidden();

    $this->actingAs($editor)
        ->get(route('settings.users.index'))
        ->assertForbidden();
});

it('lets an administrator update general settings', function () {
    $admin = userWithRole('administrator');

    $this->actingAs($admin)
        ->patch(route('settings.general.update'), [
            'site_name' => 'My CMS',
            'site_tagline' => 'Content, simplified',
            'contact_email' => 'hello@example.com',
            'logo_media_id' => null,
            'favicon_media_id' => null,
            'posts_per_page' => 12,
            'default_seo_title' => 'My CMS',
            'default_seo_description' => 'The best CMS',
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('settings', ['key' => 'site_name']);
    expect(app(\App\Services\SettingsService::class)->get('site_name'))->toBe('My CMS');
});

it('lets administrators manage users', function () {
    $admin = userWithRole('administrator');
    $editorRoleId = \App\Models\Role::query()->where('slug', 'editor')->value('id');

    $this->actingAs($admin)
        ->post(route('settings.users.store'), [
            'name' => 'New Editor',
            'email' => 'editor@example.com',
            'role_id' => $editorRoleId,
            'is_active' => true,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])
        ->assertRedirect();

    $user = User::query()->where('email', 'editor@example.com')->firstOrFail();
    expect($user->role_id)->toBe($editorRoleId);
});

it('lets editors manage taxonomy but not authors', function () {
    $editor = userWithRole('editor');

    $this->actingAs($editor)
        ->post(route('categories.store'), ['name' => 'News'])
        ->assertRedirect();

    $this->actingAs($editor)
        ->post(route('tags.store'), ['name' => 'Laravel'])
        ->assertRedirect();

    expect(Category::query()->where('name', 'News')->exists())->toBeTrue()
        ->and(Tag::query()->where('name', 'Laravel')->exists())->toBeTrue();

    $author = userWithRole('author');

    $this->actingAs($author)
        ->post(route('categories.store'), ['name' => 'Should fail'])
        ->assertForbidden();
});

it('lets editors update and delete taxonomy', function () {
    $editor = userWithRole('editor');
    $category = Category::factory()->create(['name' => 'Old category']);
    $tag = Tag::factory()->create(['name' => 'Old tag']);

    $this->actingAs($editor)
        ->patch(route('categories.update', $category), [
            'name' => 'Renamed category',
            'slug' => 'renamed-category',
        ])
        ->assertRedirect();

    $this->actingAs($editor)
        ->patch(route('tags.update', $tag), [
            'name' => 'Renamed tag',
            'slug' => 'renamed-tag',
        ])
        ->assertRedirect();

    expect($category->fresh()->slug)->toBe('renamed-category')
        ->and($tag->fresh()->slug)->toBe('renamed-tag');

    $this->actingAs($editor)
        ->delete(route('categories.destroy', $category))
        ->assertRedirect();

    $this->actingAs($editor)
        ->delete(route('tags.destroy', $tag))
        ->assertRedirect();

    expect(Category::query()->count())->toBe(0)
        ->and(Tag::query()->count())->toBe(0);
});

it('lets administrators create and manage custom roles', function () {
    $admin = userWithRole('administrator');
    $permission = \App\Models\Permission::query()->where('slug', 'pages.view')->firstOrFail();

    $this->actingAs($admin)
        ->post(route('settings.roles.store'), [
            'name' => 'Reviewer',
            'description' => 'Reads pages',
            'permissions' => [$permission->id],
        ])
        ->assertRedirect();

    $role = \App\Models\Role::query()->where('name', 'Reviewer')->firstOrFail();

    expect($role->is_system)->toBeFalse()
        ->and($role->permissions()->pluck('slug')->all())->toBe(['pages.view']);

    $this->actingAs($admin)
        ->patch(route('settings.roles.update', $role), [
            'name' => 'Senior reviewer',
            'description' => 'Reads and edits pages',
            'permissions' => [$permission->id],
        ])
        ->assertRedirect();

    expect($role->fresh()->name)->toBe('Senior reviewer');

    $this->actingAs($admin)
        ->delete(route('settings.roles.destroy', $role))
        ->assertRedirect();

    expect(\App\Models\Role::query()->whereKey($role->id)->exists())->toBeFalse();
});

it('prevents demoting or deactivating the only active administrator', function () {
    $admin = userWithRole('administrator');
    $editorRoleId = \App\Models\Role::query()->where('slug', 'editor')->value('id');

    $this->actingAs($admin)
        ->patch(route('settings.users.update', $admin), [
            'name' => $admin->name,
            'email' => $admin->email,
            'role_id' => $editorRoleId,
            'is_active' => true,
        ])
        ->assertSessionHasErrors('user');

    expect($admin->fresh()->role->slug)->toBe('administrator');
});

it('deactivates a user instead of deleting the account', function () {
    $admin = userWithRole('administrator');
    $author = userWithRole('author');

    $this->actingAs($admin)
        ->patch(route('settings.users.update', $author), [
            'name' => $author->name,
            'email' => $author->email,
            'role_id' => $author->role_id,
            'is_active' => false,
        ])
        ->assertRedirect();

    expect($author->fresh()->is_active)->toBeFalse()
        ->and(User::query()->whereKey($author->id)->exists())->toBeTrue();
});

it('stops an administrator from deactivating their own account', function () {
    $admin = userWithRole('administrator');

    $this->actingAs($admin)
        ->patch(route('settings.users.update', $admin), [
            'name' => $admin->name,
            'email' => $admin->email,
            'role_id' => $admin->role_id,
            'is_active' => false,
        ])
        ->assertSessionHasErrors('user');

    expect($admin->fresh()->is_active)->toBeTrue();
});

it('protects the administrator role from edits and deletion', function () {
    $admin = userWithRole('administrator');
    $role = \App\Models\Role::query()->where('slug', 'administrator')->firstOrFail();

    $this->actingAs($admin)
        ->patch(route('settings.roles.update', $role), [
            'name' => 'Renamed',
            'permissions' => [],
        ])
        ->assertSessionHasErrors('role');

    $this->actingAs($admin)
        ->delete(route('settings.roles.destroy', $role))
        ->assertSessionHasErrors('role');

    expect($role->fresh()->name)->not->toBe('Renamed');
});
