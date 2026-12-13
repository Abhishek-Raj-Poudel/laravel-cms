<?php

namespace App\Http\Controllers\Media;

use App\Http\Controllers\Controller;
use App\Models\MediaTag;
use App\Services\SlugService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class MediaTagController extends Controller
{
    public function store(Request $request, SlugService $slugs): RedirectResponse
    {
        Gate::authorize('create', MediaTag::class);

        $data = $request->validate(['name' => ['required', 'string', 'max:100', 'unique:media_tags,name']]);

        MediaTag::query()->create([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('media_tags', $data['name']),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Tag created.']);

        return back();
    }

    public function update(Request $request, MediaTag $tag, SlugService $slugs): RedirectResponse
    {
        Gate::authorize('update', $tag);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('media_tags', 'name')->ignore($tag->id)],
        ]);

        $tag->update([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('media_tags', $data['name'], $tag->id),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Tag renamed.']);

        return back();
    }

    public function destroy(MediaTag $tag): RedirectResponse
    {
        Gate::authorize('delete', $tag);

        $tag->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Tag deleted.']);

        return to_route('media.index');
    }
}
