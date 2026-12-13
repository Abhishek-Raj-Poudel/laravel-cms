<?php

namespace App\Http\Controllers\Media;

use App\Http\Controllers\Controller;
use App\Models\MediaCollection;
use App\Services\SlugService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class MediaCollectionController extends Controller
{
    public function store(Request $request, SlugService $slugs): RedirectResponse
    {
        Gate::authorize('create', MediaCollection::class);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:media_collections,name'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        MediaCollection::query()->create([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('media_collections', $data['name']),
            'description' => $data['description'] ?? null,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Collection created.']);

        return back();
    }

    public function update(Request $request, MediaCollection $collection, SlugService $slugs): RedirectResponse
    {
        Gate::authorize('update', $collection);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('media_collections', 'name')->ignore($collection->id)],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $collection->update([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('media_collections', $data['name'], $collection->id),
            'description' => $data['description'] ?? null,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Collection updated.']);

        return back();
    }

    public function destroy(MediaCollection $collection): RedirectResponse
    {
        Gate::authorize('delete', $collection);

        $collection->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Collection deleted.']);

        return to_route('media.index');
    }
}
