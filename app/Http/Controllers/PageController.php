<?php

namespace App\Http\Controllers;

use App\Enums\ContentStatus;
use App\Http\Requests\ContentStatusRequest;
use App\Http\Requests\PageRequest;
use App\Http\Resources\MediaResource;
use App\Http\Resources\PageResource;
use App\Models\Page;
use App\Services\ActivityLogger;
use App\Services\ContentSanitizer;
use App\Services\MediaUsageService;
use App\Services\SlugService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Page::class);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:draft,published,scheduled'],
            'sort' => ['nullable', 'in:latest,oldest,title,updated'],
        ]);

        $query = Page::query()
            ->select([
                'id', 'title', 'slug', 'template', 'status', 'published_at',
                'featured_media_id', 'created_by', 'updated_at',
            ])
            ->with(['author:id,name', 'featuredMedia.variants']);

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(fn ($q) => $q->where('title', 'like', "%{$search}%")->orWhere('slug', 'like', "%{$search}%"));
        }

        match ($filters['status'] ?? null) {
            'published' => $query->published(),
            'draft' => $query->where('status', ContentStatus::Draft),
            'scheduled' => $query->where('status', ContentStatus::Published)->where('published_at', '>', now()),
            default => null,
        };

        match ($filters['sort'] ?? 'latest') {
            'oldest' => $query->oldest(),
            'title' => $query->orderBy('title'),
            'updated' => $query->latest('updated_at'),
            default => $query->latest(),
        };

        $pages = $query->paginate(12)->withQueryString()->through(fn (Page $page) => [
            'id' => $page->id,
            'title' => $page->title,
            'slug' => $page->slug,
            'template' => $page->template,
            'status' => $page->status->value,
            'effective_status' => $page->effectiveStatus(),
            'published_at' => $page->published_at?->toIso8601String(),
            'updated_at' => $page->updated_at?->toIso8601String(),
            'author' => $page->author?->name,
            'featured_media' => $page->featuredMedia
                ? MediaResource::make($page->featuredMedia)->resolve()
                : null,
            'preview_url' => route('pages.preview', $page),
            'can_edit' => Gate::allows('update', $page),
            'can_delete' => Gate::allows('delete', $page),
        ]);

        return Inertia::render('pages/index', [
            'pages' => $pages,
            'filters' => [
                'search' => $filters['search'] ?? '',
                'status' => $filters['status'] ?? '',
                'sort' => $filters['sort'] ?? 'latest',
            ],
            'counts' => [
                'total' => Page::query()->count(),
                'published' => Page::query()->published()->count(),
                'draft' => Page::query()->where('status', ContentStatus::Draft)->count(),
                'scheduled' => Page::query()->where('status', ContentStatus::Published)->where('published_at', '>', now())->count(),
            ],
            'can' => [
                'create' => Gate::allows('create', Page::class),
                'publish' => Gate::allows('publish', Page::class),
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        Gate::authorize('create', Page::class);

        return Inertia::render('pages/create', [
            'defaults' => [
                'template' => 'default',
                'seo_title' => app(\App\Services\SettingsService::class)->get('default_seo_title'),
                'seo_description' => app(\App\Services\SettingsService::class)->get('default_seo_description'),
            ],
            'can' => [
                'publish' => Gate::allows('publish', Page::class),
            ],
        ]);
    }

    public function store(
        PageRequest $request,
        ContentSanitizer $sanitizer,
        SlugService $slugs,
        MediaUsageService $usage,
        ActivityLogger $activity,
    ): RedirectResponse {
        if ($request->validated('status') === ContentStatus::Published->value) {
            Gate::authorize('publish', Page::class);
        }

        $page = DB::transaction(function () use ($request, $sanitizer, $slugs, $usage) {
            $data = $this->prepare($request->validated(), $sanitizer, $slugs);
            $data['created_by'] = $request->user()->id;
            $data['updated_by'] = $request->user()->id;

            $page = Page::query()->create($data);
            $usage->sync($page);

            return $page;
        });

        $activity->log(
            $page->status === ContentStatus::Published ? 'page.published' : 'page.created',
            $page,
            ($page->status === ContentStatus::Published ? 'Published page ' : 'Created page ')."“{$page->title}”",
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Page saved.']);

        return to_route('pages.edit', $page);
    }

    public function edit(Request $request, Page $page): Response
    {
        Gate::authorize('update', $page);

        $page->load(['featuredMedia.variants', 'featuredMedia.tags', 'author:id,name']);

        return Inertia::render('pages/edit', [
            'page' => PageResource::make($page)->resolve(),
            'can' => [
                'publish' => Gate::allows('publish', $page),
                'delete' => Gate::allows('delete', $page),
            ],
        ]);
    }

    public function update(
        PageRequest $request,
        Page $page,
        ContentSanitizer $sanitizer,
        SlugService $slugs,
        MediaUsageService $usage,
        ActivityLogger $activity,
    ): RedirectResponse {
        if (
            $request->validated('status') === ContentStatus::Published->value
            && $page->status !== ContentStatus::Published
        ) {
            Gate::authorize('publish', $page);
        }

        $wasPublished = $page->status === ContentStatus::Published;
        $page = DB::transaction(function () use ($request, $page, $sanitizer, $slugs, $usage) {
            $data = $this->prepare($request->validated(), $sanitizer, $slugs, $page);
            $data['updated_by'] = $request->user()->id;

            $page->update($data);
            $usage->sync($page->refresh());

            return $page;
        });

        $event = match (true) {
            ! $wasPublished && $page->status === ContentStatus::Published => 'page.published',
            $wasPublished && $page->status === ContentStatus::Draft => 'page.unpublished',
            default => 'page.updated',
        };

        $activity->log($event, $page, "Updated page “{$page->title}”");
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Page updated.']);

        return to_route('pages.edit', $page);
    }

    public function updateStatus(ContentStatusRequest $request, Page $page, ActivityLogger $activity): RedirectResponse
    {
        Gate::authorize('update', $page);

        $status = ContentStatus::from($request->validated('status'));

        if ($status === ContentStatus::Published) {
            Gate::authorize('publish', $page);
        }

        $page->update([
            'status' => $status,
            'published_at' => $status === ContentStatus::Published ? ($page->published_at ?? now()) : null,
            'updated_by' => $request->user()->id,
        ]);

        $activity->log(
            $status === ContentStatus::Published ? 'page.published' : 'page.unpublished',
            $page,
            ($status === ContentStatus::Published ? 'Published page ' : 'Unpublished page ')."“{$page->title}”",
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => $status === ContentStatus::Published ? 'Page published.' : 'Page moved to draft.']);

        return back();
    }

    public function destroy(Request $request, Page $page, ActivityLogger $activity): RedirectResponse
    {
        Gate::authorize('delete', $page);

        $title = $page->title;
        $page->delete();
        $activity->log('page.deleted', null, "Deleted page “{$title}”");

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Page deleted.']);

        return to_route('pages.index');
    }

    public function preview(Request $request, Page $page): Response
    {
        Gate::authorize('view', $page);
        $page->load(['featuredMedia.variants', 'author:id,name']);

        return Inertia::render('preview', [
            'content' => [
                'type' => 'page',
                'title' => $page->title,
                'html' => $page->content,
                'excerpt' => null,
                'featured_image' => $page->featuredMedia?->previewUrl(),
                'published_at' => $page->published_at?->toFormattedDateString(),
                'status' => $page->effectiveStatus(),
                'author' => $page->author?->name,
                'category' => null,
                'tags' => [],
                'seo_title' => $page->seo_title,
                'seo_description' => $page->seo_description,
            ],
            'backUrl' => route('pages.edit', $page),
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function prepare(array $data, ContentSanitizer $sanitizer, SlugService $slugs, ?Page $page = null): array
    {
        $data['content'] = $sanitizer->clean($data['content'] ?? '');
        $data['slug'] = $slugs->unique('pages', ($data['slug'] ?? null) ?: $data['title'], $page?->id);
        $data['status'] = ContentStatus::from($data['status']);

        if ($data['status'] === ContentStatus::Published) {
            $data['published_at'] = ! empty($data['published_at'])
                ? Carbon::parse($data['published_at'])
                : ($page?->published_at ?? now());
        } else {
            $data['published_at'] = null;
        }

        return $data;
    }
}
