<?php

use App\Models\Category;
use App\Models\Tag;
use App\Models\User;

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

it('prevents deleting the only active administrator', function () {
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
