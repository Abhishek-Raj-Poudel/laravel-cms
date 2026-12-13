<?php

namespace App\Http\Controllers;

use App\Http\Resources\MediaResource;
use App\Models\Activity;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Number;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        abort_unless($request->user()?->hasPermission('pages.view'), 403);

        $pages = [
            'total' => Page::query()->count(),
            'published' => Page::query()->published()->count(),
            'draft' => Page::query()->where('status', 'draft')->count(),
        ];

        $posts = [
            'total' => Post::query()->count(),
            'published' => Post::query()->published()->count(),
            'draft' => Post::query()->where('status', 'draft')->count(),
            'scheduled' => Post::query()
                ->where('status', 'published')
                ->where('published_at', '>', now())
                ->count(),
        ];

        $media = [
            'total' => Media::query()->count(),
            'storage' => Number::fileSize((int) Media::query()->sum('size'), precision: 1),
        ];

        $recentMedia = Media::query()
            ->with(['variants', 'tags'])
            ->latest()
            ->limit(6)
            ->get();

        $recentActivity = Gate::allows('activity.view')
            ? Activity::query()
                ->with('user:id,name')
                ->latest()
                ->limit(8)
                ->get()
                ->map(fn (Activity $activity) => [
                    'id' => $activity->id,
                    'event' => $activity->event,
                    'description' => $activity->description,
                    'user' => $activity->user?->name,
                    'created_at' => $activity->created_at?->toIso8601String(),
                    'created_at_human' => $activity->created_at?->diffForHumans(),
                ])
            : collect();

        $scheduledPosts = Post::query()
            ->with(['author:id,name', 'category:id,name'])
            ->where('status', 'published')
            ->where('published_at', '>', now())
            ->orderBy('published_at')
            ->limit(4)
            ->get()
            ->map(fn (Post $post) => [
                'id' => $post->id,
                'title' => $post->title,
                'published_at' => $post->published_at?->toIso8601String(),
                'author' => $post->author?->name,
                'category' => $post->category?->name,
            ]);

        $user = $request->user();
        $canManageUsers = $user instanceof User && ($user->isAdministrator() || $user->hasPermission('users.manage'));

        return Inertia::render('dashboard', [
            'stats' => compact('pages', 'posts', 'media'),
            'recentMedia' => MediaResource::collection($recentMedia)->resolve(),
            'recentActivity' => $recentActivity,
            'scheduledPosts' => $scheduledPosts,
            'can' => [
                'createPages' => Gate::allows('create', Page::class),
                'createPosts' => Gate::allows('create', Post::class),
                'uploadMedia' => Gate::allows('create', Media::class),
                'manageUsers' => $canManageUsers,
                'manageSettings' => Gate::allows('settings.manage'),
                'viewActivity' => Gate::allows('activity.view'),
            ],
        ]);
    }
}
