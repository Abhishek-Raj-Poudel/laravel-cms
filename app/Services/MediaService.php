<?php

namespace App\Services;

use App\Jobs\ProcessMedia;
use App\Models\Media;
use App\Models\MediaCollection;
use App\Models\MediaTag;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class MediaService
{
    public function __construct(
        private readonly ActivityLogger $activity,
        private readonly SlugService $slugs,
    ) {}

    public function store(UploadedFile $file, ?int $folderId = null, ?int $userId = null): Media
    {
        $disk = config('cms.media.disk', 'public');
        $uuid = (string) Str::uuid();
        $extension = strtolower((string) ($file->getClientOriginalExtension() ?: $file->extension()));
        $extension = preg_replace('/[^a-z0-9]/', '', $extension) ?: 'bin';

        $originalName = Str::limit(trim($file->getClientOriginalName()), 255, '');
        $displayName = Str::limit(trim(pathinfo($originalName, PATHINFO_FILENAME)) ?: 'Untitled', 255, '');
        $mimeType = $file->getMimeType() ?: 'application/octet-stream';
        $size = $file->getSize() ?: 0;

        $dimensions = null;

        if (str_starts_with($mimeType, 'image/')) {
            $dimensions = @getimagesize($file->getRealPath()) ?: null;
        }

        $checksum = hash_file('sha256', $file->getRealPath()) ?: null;
        $path = $file->storeAs("media/{$uuid}", "original.{$extension}", $disk);

        if ($path === false) {
            throw ValidationException::withMessages(['files' => 'The file could not be stored. Please try again.']);
        }

        $media = DB::transaction(function () use ($uuid, $folderId, $userId, $disk, $path, $originalName, $displayName, $mimeType, $extension, $size, $dimensions, $checksum, $file) {
            return Media::query()->create([
                'uuid' => $uuid,
                'folder_id' => $folderId,
                'uploaded_by' => $userId,
                'disk' => $disk,
                'path' => $path,
                'file_name' => basename($path),
                'original_name' => $originalName,
                'display_name' => $displayName,
                'mime_type' => $mimeType,
                'extension' => $extension,
                'size' => $size,
                'width' => $dimensions[0] ?? null,
                'height' => $dimensions[1] ?? null,
                'checksum' => $checksum,
            ]);
        });

        $this->activity->log('media.uploaded', $media, "Uploaded {$originalName}", [
            'size' => $size,
            'mime_type' => $mimeType,
        ]);

        ProcessMedia::dispatch($media)->afterCommit();

        return $media;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function updateMetadata(Media $media, array $attributes): Media
    {
        $media->fill($attributes);
        $media->save();

        $this->activity->log('media.updated', $media, "Updated media {$media->display_name}");

        return $media;
    }

    /**
     * @param  array<int, string>  $tagNames
     */
    public function syncTags(Media $media, array $tagNames): void
    {
        $ids = collect($tagNames)
            ->map(fn (string $name) => trim($name))
            ->filter()
            ->unique(fn (string $name) => mb_strtolower($name))
            ->map(function (string $name) {
                $existing = MediaTag::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();

                return $existing?->id ?? MediaTag::query()->create([
                    'name' => Str::limit($name, 100, ''),
                    'slug' => $this->slugs->unique('media_tags', $name),
                ])->id;
            })
            ->all();

        $media->tags()->sync($ids);
    }

    /**
     * @param  array<int, int>  $collectionIds
     */
    public function syncCollections(Media $media, array $collectionIds): void
    {
        $valid = MediaCollection::query()->whereIn('id', $collectionIds)->pluck('id')->all();
        $media->collections()->sync($valid);
    }

    public function delete(Media $media): void
    {
        if ($media->usages()->exists()) {
            throw ValidationException::withMessages([
                'media' => "“{$media->display_name}” is in use and cannot be deleted. Remove it from the content that references it first.",
            ]);
        }

        $media->loadMissing('variants');
        $disk = Storage::disk($media->disk);
        $paths = $media->variants->pluck('path')->push($media->path)->all();
        $name = $media->display_name;

        DB::transaction(fn () => $media->delete());

        foreach (array_unique($paths) as $path) {
            $disk->delete($path);
        }

        $this->activity->log('media.deleted', null, "Deleted media {$name}");
    }

    /**
     * Move assets into a folder (null = uncategorized).
     *
     * @param  array<int, int>  $ids
     */
    public function move(array $ids, ?int $folderId): int
    {
        if ($ids === []) {
            return 0;
        }

        return Media::query()->whereIn('id', $ids)->update(['folder_id' => $folderId]);
    }
}
