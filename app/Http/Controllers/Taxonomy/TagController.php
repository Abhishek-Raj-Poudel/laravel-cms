<?php

namespace App\Http\Controllers\Taxonomy;

use App\Http\Controllers\Controller;
use App\Http\Requests\TagRequest;
use App\Models\Tag;
use App\Services\SlugService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TagController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Tag::class);

        $filters = $request->validate(['search' => ['nullable', 'string', 'max:100']]);

        $tags = Tag::query()
            ->withCount('posts')
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            ->paginate(24)
            ->withQueryString();

        return Inertia::render('taxonomy/tags', [
            'tags' => $tags,
            'filters' => ['search' => $filters['search'] ?? ''],
            'can' => [
                'manage' => Gate::allows('create', Tag::class),
            ],
        ]);
    }

    public function store(TagRequest $request, SlugService $slugs): RedirectResponse
    {
        $data = $request->validated();

        Tag::query()->create([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('tags', ($data['slug'] ?? null) ?: $data['name']),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Tag created.']);

        return to_route('tags.index');
    }

    public function update(TagRequest $request, Tag $tag, SlugService $slugs): RedirectResponse
    {
        $data = $request->validated();

        $tag->update([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('tags', ($data['slug'] ?? null) ?: $data['name'], $tag->id),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Tag updated.']);

        return to_route('tags.index');
    }

    public function destroy(Tag $tag): RedirectResponse
    {
        $this->authorize('delete', $tag);

        $tag->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Tag deleted.']);

        return to_route('tags.index');
    }
}
