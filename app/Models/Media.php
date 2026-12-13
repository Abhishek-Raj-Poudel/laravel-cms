<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Number;

class Media extends Model
{
    /** @use HasFactory<\Database\Factories\MediaFactory> */
    use HasFactory;

    protected $fillable = [
        'uuid',
        'folder_id',
        'uploaded_by',
        'disk',
        'path',
        'file_name',
        'original_name',
        'display_name',
        'title',
        'alt_text',
        'description',
        'mime_type',
        'extension',
        'size',
        'width',
        'height',
        'checksum',
        'metadata',
        'processed_at',
    ];

    public const TYPES = [
        'image' => ['image/'],
        'video' => ['video/'],
        'audio' => ['audio/'],
        'document' => [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument',
            'application/vnd.ms-excel',
            'application/vnd.ms-powerpoint',
            'application/vnd.oasis.opendocument',
            'text/plain',
            'text/csv',
        ],
        'archive' => ['application/zip', 'application/x-zip', 'application/x-rar', 'application/gzip'],
    ];

    protected function casts(): array
    {
        return [
            'size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'metadata' => 'array',
            'processed_at' => 'datetime',
        ];
    }

    public function folder(): BelongsTo
    {
        return $this->belongsTo(MediaFolder::class, 'folder_id');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function variants(): HasMany
    {
        return $this->hasMany(MediaVariant::class);
    }

    public function tags(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(MediaTag::class, 'media_tag');
    }

    public function collections(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(MediaCollection::class, 'media_collection');
    }

    public function usages(): HasMany
    {
        return $this->hasMany(MediaUsage::class);
    }

    public function variant(string $name): ?MediaVariant
    {
        if ($this->relationLoaded('variants')) {
            return $this->variants->firstWhere('name', $name);
        }

        return $this->variants()->where('name', $name)->first();
    }

    public function url(): string
    {
        return \Illuminate\Support\Facades\Storage::disk($this->disk)->url($this->path);
    }

    public function variantUrl(string $name): ?string
    {
        $variant = $this->variant($name);

        return $variant ? \Illuminate\Support\Facades\Storage::disk($variant->disk)->url($variant->path) : null;
    }

    public function thumbUrl(): ?string
    {
        if (! $this->isImage()) {
            return null;
        }

        return $this->variantUrl('thumb') ?? $this->url();
    }

    public function previewUrl(): ?string
    {
        if (! $this->isImage()) {
            return null;
        }

        return $this->variantUrl('medium') ?? $this->url();
    }

    public function isImage(): bool
    {
        return str_starts_with($this->mime_type, 'image/');
    }

    public function humanSize(): string
    {
        return Number::fileSize($this->size, precision: 1);
    }

    public function scopeSearch($query, ?string $term)
    {
        if (! $term) {
            return $query;
        }

        return $query->where(function ($query) use ($term) {
            $like = '%'.$term.'%';
            $query->where('display_name', 'like', $like)
                ->orWhere('original_name', 'like', $like)
                ->orWhere('title', 'like', $like)
                ->orWhere('alt_text', 'like', $like);
        });
    }

    public function scopeOfType($query, ?string $type)
    {
        if (! $type || ! array_key_exists($type, self::TYPES)) {
            return $query;
        }

        $prefixes = self::TYPES[$type];

        return $query->where(function ($query) use ($prefixes) {
            foreach ($prefixes as $prefix) {
                if (str_ends_with($prefix, '/')) {
                    $query->orWhere('mime_type', 'like', $prefix.'%');
                } else {
                    $query->orWhere('mime_type', 'like', $prefix.'%');
                }
            }
        });
    }
}
