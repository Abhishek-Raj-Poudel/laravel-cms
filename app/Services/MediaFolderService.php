<?php

namespace App\Services;

use App\Models\Media;
use App\Models\MediaFolder;
use Illuminate\Support\Collection;

class MediaFolderService
{
    /**
     * Flatten the folder tree depth-first for sidebar and select inputs.
     *
     * @return Collection<int, array{id: int, name: string, parent_id: int|null, depth: int, media_count: int}>
     */
    public function tree(): Collection
    {
        $folders = MediaFolder::query()
            ->withCount('media')
            ->orderBy('name')
            ->get();

        $grouped = $folders->groupBy('parent_id');
        $result = collect();

        $walk = function (?int $parentId, int $depth) use (&$walk, $grouped, $result) {
            foreach ($grouped->get($parentId, collect()) as $folder) {
                $result->push([
                    'id' => $folder->id,
                    'name' => $folder->name,
                    'parent_id' => $folder->parent_id,
                    'depth' => $depth,
                    'media_count' => $folder->media_count,
                ]);

                $walk($folder->id, $depth + 1);
            }
        };

        $walk(null, 0);

        return $result;
    }

    /**
     * @return Collection<int, array{id: int, name: string, depth: int}>
     */
    public function options(): Collection
    {
        return $this->tree()->map(fn (array $folder) => [
            'id' => $folder['id'],
            'name' => $folder['name'],
            'depth' => $folder['depth'],
        ]);
    }

    public function isDescendant(int $folderId, int $candidateParentId): bool
    {
        $cursor = MediaFolder::query()->find($candidateParentId);
        $guard = 0;

        while ($cursor !== null && $guard < 100) {
            if ($cursor->id === $folderId) {
                return true;
            }

            $cursor = $cursor->parent_id ? MediaFolder::query()->find($cursor->parent_id) : null;
            $guard++;
        }

        return false;
    }

    public function assertDeletable(MediaFolder $folder): void
    {
        if ($folder->media()->exists()) {
            abort(422, 'Move the assets out of this folder before deleting it.');
        }

        if ($folder->children()->exists()) {
            abort(422, 'Delete or move the child folders first.');
        }
    }
}
