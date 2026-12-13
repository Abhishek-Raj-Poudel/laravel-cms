<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $role = Role::query()->where('slug', 'administrator')->first();

        User::query()->updateOrCreate(
            ['email' => env('CMS_ADMIN_EMAIL', 'admin@idacms.test')],
            [
                'name' => env('CMS_ADMIN_NAME', 'CMS Administrator'),
                'password' => Hash::make(env('CMS_ADMIN_PASSWORD', 'password')),
                'role_id' => $role?->id,
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );
    }
}
