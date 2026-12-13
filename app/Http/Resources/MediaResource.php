<?php

namespace App\Http\Resources;

use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Media */
class MediaResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'display_name' => $this->display_name,
            'original_name' => $this->original_name,
            'title' => $this->title,
            'alt_text' => $this->alt_text,
            'description' => $this->description,
            'mime_type' => $this->mime_type,
            'extension' => $this->extension,
            'size' => $this->size,
            'human_size' => $this->humanSize(),
            'width' => $this->width,
            'height' => $this->height,
            'folder_id' => $this->folder_id,
            'path' => $this->path,
            'url' => $this->url(),
            'thumb_url' => $this->thumbUrl(),
            'preview_url' => $this->previewUrl(),
            'is_image' => $this->isImage(),
            'processed' => $this->processed_at !== null,
            'usages_count' => (int) ($this->usages_count ?? 0),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'tags' => $this->whenLoaded('tags', fn () => $this->tags->map(fn ($tag) => [
                'id' => $tag->id,
                'name' => $tag->name,
                'slug' => $tag->slug,
            ])->values(), []),
            'collections' => $this->whenLoaded('collections', fn () => $this->collections->map(fn ($collection) => [
                'id' => $collection->id,
                'name' => $collection->name,
                'slug' => $collection->slug,
            ])->values(), []),
            'variants' => $this->whenLoaded('variants', fn () => $this->variants->map(fn ($variant) => [
                'name' => $variant->name,
                'url' => \Illuminate\Support\Facades\Storage::disk($variant->disk)->url($variant->path),
                'width' => $variant->width,
                'height' => $variant->height,
                'size' => $variant->size,
            ])->values(), []),
        ];
    }
}
