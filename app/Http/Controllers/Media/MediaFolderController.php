<?php

namespace App\Http\Controllers\Media;

use App\Http\Controllers\Controller;
use App\Http\Requests\MediaFolderRequest;
use App\Models\MediaFolder;
use App\Services\MediaFolderService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class MediaFolderController extends Controller
{
    public function __construct(private readonly MediaFolderService $folders) {}

    public function store(MediaFolderRequest $request): RedirectResponse
    {
        MediaFolder::query()->create([
            'name' => trim($request->validated('name')),
            'parent_id' => $request->validated('parent_id'),
            'created_by' => $request->user()->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Folder created.']);

        return back();
    }

    public function update(MediaFolderRequest $request, MediaFolder $folder): RedirectResponse
    {
        $parentId = $request->validated('parent_id');

        if ($parentId && $this->folders->isDescendant($folder->id, (int) $parentId)) {
            return back()->withErrors(['parent_id' => 'A folder cannot be moved inside one of its descendants.']);
        }

        $folder->update([
            'name' => trim($request->validated('name')),
            'parent_id' => $parentId,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Folder updated.']);

        return back();
    }

    public function destroy(MediaFolder $folder): RedirectResponse
    {
        Gate::authorize('delete', $folder);

        if ($folder->media()->exists()) {
            return back()->withErrors(['folder' => 'Move the assets out of this folder before deleting it.']);
        }

        if ($folder->children()->exists()) {
            return back()->withErrors(['folder' => 'Delete or move the child folders first.']);
        }

        $folder->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Folder deleted.']);

        return back();
    }
}
