<?php

namespace App\Http\Controllers\Taxonomy;

use App\Http\Controllers\Controller;
use App\Http\Requests\CategoryRequest;
use App\Models\Category;
use App\Services\SlugService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Category::class);

        $filters = $request->validate(['search' => ['nullable', 'string', 'max:100']]);

        $categories = Category::query()
            ->withCount('posts')
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('taxonomy/categories', [
            'categories' => $categories,
            'filters' => ['search' => $filters['search'] ?? ''],
            'can' => [
                'manage' => Gate::allows('create', Category::class),
            ],
        ]);
    }

    public function store(CategoryRequest $request, SlugService $slugs): RedirectResponse
    {
        $data = $request->validated();

        Category::query()->create([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('categories', ($data['slug'] ?? null) ?: $data['name']),
            'description' => $data['description'] ?? null,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Category created.']);

        return to_route('categories.index');
    }

    public function update(CategoryRequest $request, Category $category, SlugService $slugs): RedirectResponse
    {
        $data = $request->validated();

        $category->update([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('categories', ($data['slug'] ?? null) ?: $data['name'], $category->id),
            'description' => $data['description'] ?? null,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Category updated.']);

        return to_route('categories.index');
    }

    public function destroy(Category $category): RedirectResponse
    {
        $this->authorize('delete', $category);

        $category->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Category deleted. Its posts are now uncategorized.']);

        return to_route('categories.index');
    }
}
