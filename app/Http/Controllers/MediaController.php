<?php

namespace App\Http\Controllers;

use App\Http\Requests\MediaBulkRequest;
use App\Http\Requests\MediaUpdateRequest;
use App\Http\Requests\MediaUploadRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Models\MediaCollection;
use App\Models\MediaTag;
use App\Services\MediaFolderService;
use App\Services\MediaService;
use App\Services\SettingsService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MediaController extends Controller
{
    public function __construct(
        private readonly MediaFolderService $folders,
        private readonly SettingsService $settings,
    ) {}

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Media::class);

        $filters = $this->validateFilters($request);
        $media = $this->filteredQuery($filters)
            ->paginate(24)
            ->withQueryString()
            ->through(fn (Media $item) => MediaResource::make($item)->resolve());

        return Inertia::render('media/index', [
            'media' => $media,
            'folders' => $this->folders->tree(),
            'tags' => MediaTag::query()->withCount('media')->orderBy('name')->get(['id', 'name', 'slug']),
            'collections' => MediaCollection::query()->withCount('media')->orderBy('name')->get(['id', 'name', 'slug', 'description']),
            'filters' => $this->normalizedFilters($filters),
            'counts' => [
                'all' => Media::query()->count(),
                'uncategorized' => Media::query()->whereNull('folder_id')->count(),
                'image' => Media::query()->ofType('image')->count(),
                'video' => Media::query()->ofType('video')->count(),
                'document' => Media::query()->ofType('document')->count(),
            ],
            'limits' => [
                'max_upload_mb' => (int) $this->settings->get('media_max_upload_mb', 20),
                'allowed_extensions' => $this->settings->get('media_allowed_extensions', []),
            ],
            'can' => [
                'upload' => Gate::allows('create', Media::class),
                'update' => $request->user()->hasPermission('media.update') || $request->user()->isAdministrator(),
                'delete' => $request->user()->hasPermission('media.delete') || $request->user()->isAdministrator(),
                'organize' => $request->user()->hasPermission('media.folders.manage') || $request->user()->isAdministrator(),
            ],
        ]);
    }

    /**
     * JSON endpoint used by the reusable media picker.
     */
    public function browse(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Media::class);

        $filters = $this->validateFilters($request);
        $media = $this->filteredQuery($filters)->paginate(24)->withQueryString();

        return response()->json([
            ...MediaResource::collection($media)->response()->getData(true),
            'folders' => $this->folders->tree(),
            'limits' => [
                'max_upload_mb' => (int) $this->settings->get('media_max_upload_mb', 20),
                'allowed_extensions' => $this->settings->get('media_allowed_extensions', []),
            ],
        ]);
    }

    public function store(MediaUploadRequest $request, MediaService $mediaService): JsonResponse|RedirectResponse
    {
        $folderId = $request->validated('folder_id');
        $created = new \Illuminate\Database\Eloquent\Collection();

        foreach ($request->file('files', []) as $file) {
            $created->push($mediaService->store($file, $folderId ? (int) $folderId : null, $request->user()->id));
        }

        $created->load(['variants', 'tags', 'collections']);

        if ($request->expectsJson()) {
            return response()->json([
                'data' => MediaResource::collection($created)->resolve(),
                'message' => $created->count().' '.str('file')->plural($created->count()).' uploaded.',
            ]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $created->count().' '.str('file')->plural($created->count()).' uploaded.',
        ]);

        return back();
    }

    public function update(MediaUpdateRequest $request, Media $media, MediaService $mediaService): JsonResponse|RedirectResponse
    {
        $data = $request->validated();

        $media = $mediaService->updateMetadata($media, Arr::only($data, [
            'display_name', 'title', 'alt_text', 'description', 'folder_id',
        ]));
        $mediaService->syncTags($media, $data['tags'] ?? []);
        $mediaService->syncCollections($media, $data['collections'] ?? []);
        $media->load(['variants', 'tags', 'collections']);

        if ($request->expectsJson()) {
            return response()->json(['data' => MediaResource::make($media)->resolve()]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Media details saved.']);

        return back();
    }

    public function destroy(Request $request, Media $media, MediaService $mediaService): RedirectResponse
    {
        Gate::authorize('delete', $media);

        try {
            $mediaService->delete($media);
        } catch (ValidationException $exception) {
            throw $exception;
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Media deleted.']);

        return back();
    }

    public function bulk(MediaBulkRequest $request, MediaService $mediaService): RedirectResponse
    {
        $ids = array_map('intval', $request->validated('ids'));

        if ($request->validated('action') === 'move') {
            $folderId = $request->validated('folder_id');
            $count = $mediaService->move($ids, $folderId ? (int) $folderId : null);

            Inertia::flash('toast', ['type' => 'success', 'message' => "Moved {$count} assets."]);

            return back();
        }

        $deleted = 0;
        $blocked = [];

        foreach (Media::query()->whereIn('id', $ids)->get() as $media) {
            try {
                $mediaService->delete($media);
                $deleted++;
            } catch (ValidationException) {
                $blocked[] = $media->display_name;
            }
        }

        if ($blocked !== []) {
            $message = $deleted.' deleted. '.count($blocked).' could not be deleted because they are in use: '.implode(', ', array_slice($blocked, 0, 3)).(count($blocked) > 3 ? '…' : '');
            Inertia::flash('toast', ['type' => 'warning', 'message' => $message]);
        } else {
            Inertia::flash('toast', ['type' => 'success', 'message' => "Deleted {$deleted} assets."]);
        }

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validateFilters(Request $request): array
    {
        return $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'type' => ['nullable', 'in:image,video,audio,document,archive'],
            'folder' => ['nullable', 'string', 'max:20'],
            'tag' => ['nullable', 'integer', 'exists:media_tags,id'],
            'collection' => ['nullable', 'integer', 'exists:media_collections,id'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'sort' => ['nullable', 'in:newest,oldest,name,name_desc,size,size_desc'],
        ]);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function filteredQuery(array $filters): Builder
    {
        $query = Media::query()
            ->with(['variants', 'tags:id,name,slug', 'collections:id,name,slug'])
            ->withCount('usages')
            ->search($filters['search'] ?? null)
            ->ofType($filters['type'] ?? null);

        $folder = $filters['folder'] ?? null;

        if ($folder === 'uncategorized') {
            $query->whereNull('folder_id');
        } elseif ($folder !== null && ctype_digit((string) $folder)) {
            $query->where('folder_id', (int) $folder);
        }

        if (! empty($filters['tag'])) {
            $query->whereHas('tags', fn (Builder $q) => $q->where('media_tags.id', $filters['tag']));
        }

        if (! empty($filters['collection'])) {
            $query->whereHas('collections', fn (Builder $q) => $q->where('media_collections.id', $filters['collection']));
        }

        if (! empty($filters['from'])) {
            $query->whereDate('created_at', '>=', $filters['from']);
        }

        if (! empty($filters['to'])) {
            $query->whereDate('created_at', '<=', $filters['to']);
        }

        match ($filters['sort'] ?? 'newest') {
            'oldest' => $query->oldest(),
            'name' => $query->orderBy('display_name'),
            'name_desc' => $query->orderByDesc('display_name'),
            'size' => $query->orderBy('size'),
            'size_desc' => $query->orderByDesc('size'),
            default => $query->latest(),
        };

        return $query;
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    private function normalizedFilters(array $filters): array
    {
        return [
            'search' => $filters['search'] ?? '',
            'type' => $filters['type'] ?? '',
            'folder' => $filters['folder'] ?? 'all',
            'tag' => $filters['tag'] ?? '',
            'collection' => $filters['collection'] ?? '',
            'from' => $filters['from'] ?? '',
            'to' => $filters['to'] ?? '',
            'sort' => $filters['sort'] ?? 'newest',
        ];
    }
}
