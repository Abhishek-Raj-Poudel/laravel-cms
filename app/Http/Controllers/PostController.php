<?php

namespace App\Http\Controllers;

use App\Enums\ContentStatus;
use App\Http\Requests\ContentStatusRequest;
use App\Http\Requests\PostRequest;
use App\Http\Resources\MediaResource;
use App\Http\Resources\PostResource;
use App\Models\Category;
use App\Models\Post;
use App\Models\Tag;
use App\Models\User;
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

class PostController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Post::class);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:draft,published,scheduled'],
            'category' => ['nullable', 'integer', 'exists:categories,id'],
            'tag' => ['nullable', 'integer', 'exists:tags,id'],
            'sort' => ['nullable', 'in:latest,oldest,title,updated'],
        ]);

        $query = Post::query()
            ->select([
                'id', 'title', 'slug', 'excerpt', 'status', 'published_at', 'category_id',
                'author_id', 'featured_media_id', 'created_by', 'updated_at',
            ])
            ->with(['category:id,name', 'author:id,name', 'featuredMedia.variants', 'tags:id,name']);

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(fn ($q) => $q->where('title', 'like', "%{$search}%")->orWhere('slug', 'like', "%{$search}%"));
        }

        if (! empty($filters['category'])) {
            $query->where('category_id', $filters['category']);
        }

        if (! empty($filters['tag'])) {
            $query->whereHas('tags', fn ($q) => $q->where('tags.id', $filters['tag']));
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

        $posts = $query->paginate(12)->withQueryString()->through(fn (Post $post) => [
            'id' => $post->id,
            'title' => $post->title,
            'slug' => $post->slug,
            'excerpt' => $post->excerpt,
            'status' => $post->status->value,
            'effective_status' => $post->effectiveStatus(),
            'published_at' => $post->published_at?->toIso8601String(),
            'updated_at' => $post->updated_at?->toIso8601String(),
            'category' => $post->category?->name,
            'author' => $post->author?->name,
            'tags' => $post->tags->pluck('name')->values(),
            'featured_media' => $post->featuredMedia
                ? MediaResource::make($post->featuredMedia)->resolve()
                : null,
            'preview_url' => route('posts.preview', $post),
            'can_edit' => Gate::allows('update', $post),
            'can_delete' => Gate::allows('delete', $post),
        ]);

        return Inertia::render('posts/index', [
            'posts' => $posts,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'tags' => Tag::query()->orderBy('name')->get(['id', 'name']),
            'filters' => [
                'search' => $filters['search'] ?? '',
                'status' => $filters['status'] ?? '',
                'category' => $filters['category'] ?? '',
                'tag' => $filters['tag'] ?? '',
                'sort' => $filters['sort'] ?? 'latest',
            ],
            'counts' => [
                'total' => Post::query()->count(),
                'published' => Post::query()->published()->count(),
                'draft' => Post::query()->where('status', ContentStatus::Draft)->count(),
                'scheduled' => Post::query()->where('status', ContentStatus::Published)->where('published_at', '>', now())->count(),
            ],
            'can' => [
                'create' => Gate::allows('create', Post::class),
                'publish' => Gate::allows('publish', Post::class),
            ],
        ]);
    }

    public function create(): Response
    {
        Gate::authorize('create', Post::class);

        return Inertia::render('posts/create', [
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'tags' => Tag::query()->orderBy('name')->get(['id', 'name']),
            'authors' => User::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'defaults' => [
                'author_id' => request()->user()->id,
                'seo_title' => app(\App\Services\SettingsService::class)->get('default_seo_title'),
                'seo_description' => app(\App\Services\SettingsService::class)->get('default_seo_description'),
            ],
            'can' => [
                'publish' => Gate::allows('publish', Post::class),
            ],
        ]);
    }

    public function store(
        PostRequest $request,
        ContentSanitizer $sanitizer,
        SlugService $slugs,
        MediaUsageService $usage,
        ActivityLogger $activity,
    ): RedirectResponse {
        if ($request->validated('status') === ContentStatus::Published->value) {
            Gate::authorize('publish', Post::class);
        }

        $post = DB::transaction(function () use ($request, $sanitizer, $slugs, $usage) {
            $data = $this->prepare($request->validated(), $sanitizer, $slugs);
            $data['created_by'] = $request->user()->id;
            $data['updated_by'] = $request->user()->id;

            $post = Post::query()->create($data);
            $post->tags()->sync($request->validated('tags') ?? []);
            $usage->sync($post);

            return $post;
        });

        $activity->log(
            $post->status === ContentStatus::Published ? 'post.published' : 'post.created',
            $post,
            ($post->status === ContentStatus::Published ? 'Published post ' : 'Created post ')."“{$post->title}”",
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Post saved.']);

        return to_route('posts.edit', $post);
    }

    public function edit(Request $request, Post $post): Response
    {
        Gate::authorize('update', $post);

        $post->load(['featuredMedia.variants', 'category:id,name', 'author:id,name', 'tags:id,name']);

        return Inertia::render('posts/edit', [
            'post' => PostResource::make($post)->resolve(),
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'tags' => Tag::query()->orderBy('name')->get(['id', 'name']),
            'authors' => User::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'can' => [
                'publish' => Gate::allows('publish', $post),
                'delete' => Gate::allows('delete', $post),
            ],
        ]);
    }

    public function update(
        PostRequest $request,
        Post $post,
        ContentSanitizer $sanitizer,
        SlugService $slugs,
        MediaUsageService $usage,
        ActivityLogger $activity,
    ): RedirectResponse {
        if (
            $request->validated('status') === ContentStatus::Published->value
            && $post->status !== ContentStatus::Published
        ) {
            Gate::authorize('publish', $post);
        }

        $wasPublished = $post->status === ContentStatus::Published;

        $post = DB::transaction(function () use ($request, $post, $sanitizer, $slugs, $usage) {
            $data = $this->prepare($request->validated(), $sanitizer, $slugs, $post);
            $data['updated_by'] = $request->user()->id;

            $post->update($data);
            $post->tags()->sync($request->validated('tags') ?? []);
            $usage->sync($post->refresh());

            return $post;
        });

        $event = match (true) {
            ! $wasPublished && $post->status === ContentStatus::Published => 'post.published',
            $wasPublished && $post->status === ContentStatus::Draft => 'post.unpublished',
            default => 'post.updated',
        };

        $activity->log($event, $post, "Updated post “{$post->title}”");
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Post updated.']);

        return to_route('posts.edit', $post);
    }

    public function updateStatus(ContentStatusRequest $request, Post $post, ActivityLogger $activity): RedirectResponse
    {
        Gate::authorize('update', $post);

        $status = ContentStatus::from($request->validated('status'));

        if ($status === ContentStatus::Published) {
            Gate::authorize('publish', $post);
        }

        $post->update([
            'status' => $status,
            'published_at' => $status === ContentStatus::Published ? ($post->published_at ?? now()) : null,
            'updated_by' => $request->user()->id,
        ]);

        $activity->log(
            $status === ContentStatus::Published ? 'post.published' : 'post.unpublished',
            $post,
            ($status === ContentStatus::Published ? 'Published post ' : 'Unpublished post ')."“{$post->title}”",
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => $status === ContentStatus::Published ? 'Post published.' : 'Post moved to draft.']);

        return back();
    }

    public function destroy(Request $request, Post $post, ActivityLogger $activity): RedirectResponse
    {
        Gate::authorize('delete', $post);

        $title = $post->title;
        $post->delete();
        $activity->log('post.deleted', null, "Deleted post “{$title}”");

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Post deleted.']);

        return to_route('posts.index');
    }

    public function preview(Request $request, Post $post): Response
    {
        Gate::authorize('view', $post);
        $post->load(['featuredMedia.variants', 'category:id,name', 'author:id,name', 'tags:id,name']);

        return Inertia::render('preview', [
            'content' => [
                'type' => 'post',
                'title' => $post->title,
                'html' => $post->content,
                'excerpt' => $post->excerpt,
                'featured_image' => $post->featuredMedia?->previewUrl(),
                'published_at' => ($post->published_at ?? $post->created_at)?->toFormattedDateString(),
                'status' => $post->effectiveStatus(),
                'author' => $post->author?->name,
                'category' => $post->category?->name,
                'tags' => $post->tags->pluck('name')->values(),
                'seo_title' => $post->seo_title,
                'seo_description' => $post->seo_description,
            ],
            'backUrl' => route('posts.edit', $post),
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function prepare(array $data, ContentSanitizer $sanitizer, SlugService $slugs, ?Post $post = null): array
    {
        $data['content'] = $sanitizer->clean($data['content'] ?? '');
        $data['slug'] = $slugs->unique('posts', ($data['slug'] ?? null) ?: $data['title'], $post?->id);
        $data['status'] = ContentStatus::from($data['status']);
        $data['author_id'] = $data['author_id'] ?? $post?->author_id ?? request()->user()->id;

        if (blank($data['excerpt'] ?? null)) {
            $data['excerpt'] = $sanitizer->plainText($data['content'], 280) ?: null;
        }

        if ($data['status'] === ContentStatus::Published) {
            $data['published_at'] = ! empty($data['published_at'])
                ? Carbon::parse($data['published_at'])
                : ($post?->published_at ?? now());
        } else {
            $data['published_at'] = null;
        }

        return $data;
    }
}
