<?php

namespace App\Services;

use App\Models\Media;
use App\Models\MediaUsage;
use App\Models\Setting;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class MediaUsageService
{
    /**
     * Rebuild the usage records for a content owner (page, post, future entities).
     */
    public function sync(Model $owner): void
    {
        $usages = [];

        if (! empty($owner->featured_media_id)) {
            $usages[] = [(int) $owner->featured_media_id, 'featured_image'];
        }

        foreach ($this->referencedMediaIds($owner->content ?? '') as $id) {
            $usages[] = [$id, 'content'];
        }

        $this->replaceUsages($owner, $usages);
    }

    /**
     * Track media referenced from CMS settings (branding images). Settings are
     * stored as key/value rows, so each row owns its own usage records.
     */
    public function syncSettings(): void
    {
        $fields = [
            'logo_media_id' => 'logo',
            'favicon_media_id' => 'favicon',
        ];

        Setting::query()
            ->whereIn('key', array_keys($fields))
            ->get()
            ->each(function (Setting $setting) use ($fields) {
                $mediaId = (int) $setting->value;

                $this->replaceUsages(
                    $setting,
                    $mediaId > 0 ? [[$mediaId, $fields[$setting->key]]] : [],
                );
            });
    }

    /**
     * @param  array<int, array{0: int, 1: string}>  $usages
     */
    public function replaceUsages(Model $owner, array $usages): void
    {
        $usages = collect($usages)
            ->filter(fn (array $usage) => $usage[0] > 0)
            ->unique(fn (array $usage) => $usage[0].':'.$usage[1])
            ->values();

        $validIds = Media::query()
            ->whereIn('id', $usages->pluck(0)->unique())
            ->pluck('id');

        DB::transaction(function () use ($owner, $usages, $validIds) {
            $owner->mediaUsages()->delete();

            $rows = $usages
                ->filter(fn (array $usage) => $validIds->contains($usage[0]))
                ->map(fn (array $usage) => [
                    'media_id' => $usage[0],
                    'usable_type' => $owner->getMorphClass(),
                    'usable_id' => $owner->getKey(),
                    'field' => $usage[1],
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
                ->all();

            if ($rows !== []) {
                MediaUsage::query()->insert($rows);
            }
        });
    }

    /**
     * Extract media ids from sanitized HTML. The editor writes data-media-id, but
     * pasted assets that point at a known storage path are resolved too.
     *
     * @return array<int, int>
     */
    public function referencedMediaIds(?string $html): array
    {
        if ($html === null || trim($html) === '') {
            return [];
        }

        $ids = [];

        if (preg_match_all('/data-media-id=["\']?(\d+)/i', $html, $matches)) {
            $ids = array_map('intval', $matches[1]);
        }

        if (preg_match_all('/<img\b[^>]*\bsrc=["\']([^"\']+)["\']/i', $html, $matches)) {
            $uuids = [];

            foreach ($matches[1] as $src) {
                $path = parse_url(html_entity_decode($src), PHP_URL_PATH) ?: '';
                $path = ltrim($path, '/');

                if (! str_starts_with($path, 'storage/')) {
                    continue;
                }

                $path = substr($path, strlen('storage/'));

                // Any derived variant lives under the same media UUID.
                if (preg_match('#^media/([0-9a-f-]{36})/#i', $path, $match)) {
                    $uuids[] = $match[1];
                }
            }

            if ($uuids !== []) {
                $ids = array_merge($ids, Media::query()->whereIn('uuid', $uuids)->pluck('id')->all());
            }
        }

        return array_values(array_unique(array_filter($ids)));
    }
}
