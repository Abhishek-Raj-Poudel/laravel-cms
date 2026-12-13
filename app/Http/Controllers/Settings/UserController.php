<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\UserRequest;
use App\Models\Role;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', User::class);

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'integer', 'exists:roles,id'],
        ]);

        $users = User::query()
            ->with('role:id,name,slug')
            ->when($filters['search'] ?? null, fn ($query, $search) => $query
                ->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")))
            ->when($filters['role'] ?? null, fn ($query, $role) => $query->where('role_id', $role))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_active' => $user->is_active,
                'role' => $user->role?->only(['id', 'name', 'slug']),
                'two_factor_enabled' => $user->two_factor_confirmed_at !== null,
                'created_at' => $user->created_at?->toIso8601String(),
            ]);

        return Inertia::render('settings/users', [
            'users' => $users,
            'roles' => Role::query()->orderBy('name')->get(['id', 'name', 'slug']),
            'filters' => [
                'search' => $filters['search'] ?? '',
                'role' => $filters['role'] ?? '',
            ],
            'can' => [
                'manage' => Gate::allows('create', User::class),
            ],
        ]);
    }

    public function store(UserRequest $request, ActivityLogger $activity): RedirectResponse
    {
        $data = $request->validated();
        $data['email_verified_at'] = now();

        $user = User::query()->create($data);
        $activity->log('user.created', $user, "Added user {$user->name}");

        Inertia::flash('toast', ['type' => 'success', 'message' => 'User created.']);

        return back();
    }

    public function update(UserRequest $request, User $user, ActivityLogger $activity): RedirectResponse
    {
        $data = $request->validated();
        $actor = $request->user();
        $administratorRoleId = Role::query()->where('slug', 'administrator')->value('id');

        if ($actor->is($user) && ((int) $data['role_id'] !== (int) $user->role_id || ! $data['is_active'])) {
            return back()->withErrors(['user' => 'You cannot change your own role or deactivate your own account.']);
        }

        $isLastAdministrator = $user->role?->slug === 'administrator'
            && User::query()->where('role_id', $administratorRoleId)->where('is_active', true)->count() <= 1;

        if ($isLastAdministrator && ((int) $data['role_id'] !== (int) $administratorRoleId || ! $data['is_active'])) {
            return back()->withErrors(['user' => 'At least one active administrator must remain.']);
        }

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);
        $activity->log('user.updated', $user, "Updated user {$user->name}");

        Inertia::flash('toast', ['type' => 'success', 'message' => 'User updated.']);

        return back();
    }

    public function destroy(Request $request, User $user, ActivityLogger $activity): RedirectResponse
    {
        Gate::authorize('delete', $user);

        if ($request->user()->is($user)) {
            return back()->withErrors(['user' => 'You cannot delete your own account here.']);
        }

        if ($user->role?->slug === 'administrator') {
            $administratorRoleId = Role::query()->where('slug', 'administrator')->value('id');
            $activeAdmins = User::query()->where('role_id', $administratorRoleId)->where('is_active', true)->count();

            if ($activeAdmins <= 1) {
                return back()->withErrors(['user' => 'At least one active administrator must remain.']);
            }
        }

        $name = $user->name;
        $user->delete();
        $activity->log('user.deleted', null, "Deleted user {$name}");

        Inertia::flash('toast', ['type' => 'success', 'message' => 'User deleted.']);

        return back();
    }
}
