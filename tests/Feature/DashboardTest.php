<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleAndPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $this->seed(RoleAndPermissionSeeder::class);

        $user = User::factory()->create([
            'role_id' => Role::query()->where('slug', 'editor')->value('id'),
        ]);
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertOk();
    }

    public function test_users_without_content_access_are_forbidden()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->get(route('dashboard'))->assertForbidden();
    }

    public function test_the_activity_feed_requires_activity_permission()
    {
        $this->seed(RoleAndPermissionSeeder::class);

        $user = User::factory()->create([
            'role_id' => Role::query()->where('slug', 'author')->value('id'),
        ]);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('can.viewActivity', false)
                ->where('recentActivity', []));
    }

    public function test_recent_media_is_passed_as_a_flat_array()
    {
        $this->seed(RoleAndPermissionSeeder::class);

        $user = User::factory()->create([
            'role_id' => Role::query()->where('slug', 'editor')->value('id'),
        ]);
        $media = Media::factory()->create(['uploaded_by' => $user->id]);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('recentMedia', 1)
                ->where('recentMedia.0.id', $media->id));
    }
}
