<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleAndPermissionSeeder extends Seeder
{
    public function run(): void
    {
        $catalogue = config('cms.permissions', []);

        foreach ($catalogue as $group => $permissions) {
            foreach ($permissions as $slug => $name) {
                Permission::query()->updateOrCreate(
                    ['slug' => $slug],
                    ['name' => $name, 'group' => $group],
                );
            }
        }

        $all = Permission::query()->pluck('id')->all();

        $matrix = [
            'administrator' => $all,
            'editor' => $this->ids([
                'pages.view', 'pages.create', 'pages.update', 'pages.delete', 'pages.publish',
                'posts.view', 'posts.create', 'posts.update', 'posts.delete', 'posts.publish',
                'taxonomy.manage',
                'media.view', 'media.upload', 'media.update', 'media.delete', 'media.folders.manage',
                'activity.view',
            ]),
            'author' => $this->ids([
                'pages.view', 'pages.create', 'pages.update.own',
                'posts.view', 'posts.create', 'posts.update.own',
                'media.view', 'media.upload',
            ]),
        ];

        foreach (config('cms.roles', []) as $slug => $definition) {
            $role = Role::query()->updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $definition['name'],
                    'description' => $definition['description'],
                    'is_system' => $slug === 'administrator',
                ],
            );

            $role->permissions()->sync($matrix[$slug] ?? []);
        }
    }

    /**
     * @param  array<int, string>  $slugs
     * @return array<int, int>
     */
    private function ids(array $slugs): array
    {
        return Permission::query()->whereIn('slug', $slugs)->pluck('id')->all();
    }
}
