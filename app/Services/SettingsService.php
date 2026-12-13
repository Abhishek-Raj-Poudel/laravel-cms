<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class SettingsService
{
    private const CACHE_KEY = 'cms.settings';

    /** @var array<string, mixed>|null */
    private ?array $memo = null;

    /** @return array<string, mixed> */
    public function all(): array
    {
        if ($this->memo !== null) {
            return $this->memo;
        }

        return $this->memo = Cache::rememberForever(self::CACHE_KEY, function () {
            $defaults = config('cms.defaults', []);

            if (! \Illuminate\Support\Facades\Schema::hasTable('settings')) {
                return $defaults;
            }

            $stored = Setting::query()->pluck('value', 'key')->all();

            return array_replace($defaults, $stored);
        });
    }

    public function get(string $key, mixed $default = null): mixed
    {
        return data_get($this->all(), $key, $default);
    }

    /**
     * Persist a group of settings. Values are JSON encoded by the model cast.
     *
     * @param  array<string, mixed>  $values
     */
    public function update(array $values, string $group = 'general'): void
    {
        $existing = Setting::query()->whereIn('key', array_keys($values))->pluck('group', 'key');

        DB::transaction(function () use ($values, $group, $existing) {
            foreach ($values as $key => $value) {
                Setting::query()->updateOrCreate(
                    ['key' => $key],
                    [
                        'group' => $existing[$key] ?? $group,
                        'value' => $value,
                        'type' => $this->typeOf($value),
                    ],
                );
            }
        });

        $this->forget();
    }

    public function forget(): void
    {
        $this->memo = null;
        Cache::forget(self::CACHE_KEY);
    }

    private function typeOf(mixed $value): string
    {
        return match (true) {
            is_bool($value) => 'boolean',
            is_int($value) => 'integer',
            is_array($value) => 'json',
            default => 'string',
        };
    }
}
