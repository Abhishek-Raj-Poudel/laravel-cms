<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingsSeeder extends Seeder
{
    public function run(): void
    {
        $groups = [
            'site_name' => 'general',
            'site_tagline' => 'general',
            'contact_email' => 'general',
            'logo_media_id' => 'general',
            'favicon_media_id' => 'general',
            'posts_per_page' => 'general',
            'default_seo_title' => 'general',
            'default_seo_description' => 'general',
            'media_max_upload_mb' => 'media',
            'media_allowed_extensions' => 'media',
        ];

        foreach (config('cms.defaults', []) as $key => $value) {
            Setting::query()->firstOrCreate(
                ['key' => $key],
                [
                    'group' => $groups[$key] ?? 'general',
                    'value' => $value,
                    'type' => match (true) {
                        is_bool($value) => 'boolean',
                        is_int($value) => 'integer',
                        is_array($value) => 'json',
                        default => 'string',
                    },
                ],
            );
        }
    }
}
