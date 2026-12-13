<?php

namespace Database\Factories;

use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Media>
 */
class MediaFactory extends Factory
{
    protected $model = Media::class;

    public function definition(): array
    {
        $uuid = (string) Str::uuid();
        $name = fake()->words(3, true);

        return [
            'uuid' => $uuid,
            'folder_id' => null,
            'uploaded_by' => null,
            'disk' => 'public',
            'path' => "media/{$uuid}/original.jpg",
            'file_name' => 'original.jpg',
            'original_name' => Str::slug($name).'.jpg',
            'display_name' => $name,
            'title' => null,
            'alt_text' => null,
            'description' => null,
            'mime_type' => 'image/jpeg',
            'extension' => 'jpg',
            'size' => fake()->numberBetween(50_000, 2_000_000),
            'width' => 1200,
            'height' => 800,
            'checksum' => hash('sha256', $uuid),
            'metadata' => null,
            'processed_at' => now(),
        ];
    }

    public function document(): static
    {
        return $this->state(fn () => [
            'mime_type' => 'application/pdf',
            'extension' => 'pdf',
            'path' => 'media/'.Str::uuid().'/original.pdf',
            'file_name' => 'original.pdf',
            'original_name' => 'document.pdf',
            'width' => null,
            'height' => null,
        ]);
    }
}
