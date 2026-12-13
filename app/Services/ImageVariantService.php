<?php

namespace App\Services;

use App\Models\Media;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Encoders\WebpEncoder;
use Intervention\Image\Laravel\Facades\Image;

class ImageVariantService
{
    /**
     * Generate the configured responsive WebP variants for an image asset.
     * Originals are immutable; variants are derived files.
     */
    public function generate(Media $media): void
    {
        if (! $media->isImage()) {
            return;
        }

        $disk = Storage::disk($media->disk);

        if (! $disk->exists($media->path)) {
            Log::warning('Media source file missing for variant generation.', [
                'media_id' => $media->id,
                'path' => $media->path,
            ]);

            return;
        }

        $source = $disk->path($media->path);
        $image = Image::decodePath($source);
        $sourceWidth = $image->width();
        $sourceHeight = $image->height();

        $variants = config('cms.media.variants', []);
        $created = [];

        foreach ($variants as $name => $settings) {
            $targetWidth = min((int) $settings['width'], $sourceWidth);

            // Do not create duplicates when the source is already smaller than
            // the requested size, except for the thumbnail.
            if ($name !== 'thumb' && $targetWidth >= $sourceWidth) {
                continue;
            }

            $scaled = Image::decodePath($source)->scaleDown(width: $targetWidth);
            $encoded = $scaled->encode(new WebpEncoder(quality: (int) $settings['quality']));

            $path = "media/{$media->uuid}/{$name}.webp";
            $disk->put($path, $encoded->toString());

            $media->variants()->updateOrCreate(
                ['name' => $name],
                [
                    'format' => 'webp',
                    'disk' => $media->disk,
                    'path' => $path,
                    'width' => $scaled->width(),
                    'height' => $scaled->height(),
                    'size' => $encoded->size(),
                ],
            );

            $created[] = $name;
        }

        $media->forceFill([
            'width' => $sourceWidth,
            'height' => $sourceHeight,
            'processed_at' => now(),
        ])->save();

        $this->pruneStaleVariants($media, array_keys($variants));
    }

    /**
     * @param  array<int, string>  $keep
     */
    private function pruneStaleVariants(Media $media, array $keep): void
    {
        $media->variants()
            ->whereNotIn('name', $keep)
            ->get()
            ->each(function ($variant) use ($media) {
                Storage::disk($variant->disk)->delete($variant->path);
                $variant->delete();
            });
    }
}
