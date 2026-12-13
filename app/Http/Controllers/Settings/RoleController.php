<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\RoleRequest;
use App\Models\Permission;
use App\Models\Role;
use App\Services\ActivityLogger;
use App\Services\SlugService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RoleController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Role::class);

        $roles = Role::query()
            ->withCount(['users', 'permissions'])
            ->with('permissions:id,name,slug,group')
            ->orderBy('name')
            ->get()
            ->map(fn (Role $role) => [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
                'description' => $role->description,
                'is_system' => $role->is_system,
                'users_count' => $role->users_count,
                'permissions' => $role->permissions->pluck('id')->values(),
            ]);

        $permissions = Permission::query()
            ->orderBy('group')
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'group'])
            ->groupBy('group');

        return Inertia::render('settings/roles', [
            'roles' => $roles,
            'permissionGroups' => $permissions,
            'can' => [
                'manage' => Gate::allows('create', Role::class),
            ],
        ]);
    }

    public function store(RoleRequest $request, SlugService $slugs, ActivityLogger $activity): RedirectResponse
    {
        $data = $request->validated();

        $role = Role::query()->create([
            'name' => trim($data['name']),
            'slug' => $slugs->unique('roles', $data['name']),
            'description' => $data['description'] ?? null,
            'is_system' => false,
        ]);

        $role->permissions()->sync($data['permissions'] ?? []);
        $activity->log('role.created', $role, "Created role {$role->name}");

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Role created.']);

        return back();
    }

    public function update(RoleRequest $request, Role $role, ActivityLogger $activity): RedirectResponse
    {
        if ($role->is_system) {
            return back()->withErrors(['role' => 'System roles cannot be edited.']);
        }

        $data = $request->validated();

        $role->update([
            'name' => trim($data['name']),
            'description' => $data['description'] ?? null,
        ]);

        $role->permissions()->sync($data['permissions'] ?? []);
        $activity->log('role.updated', $role, "Updated role {$role->name}");

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Role updated.']);

        return back();
    }

    public function destroy(Role $role): RedirectResponse
    {
        Gate::authorize('delete', $role);

        if ($role->is_system) {
            return back()->withErrors(['role' => 'System roles cannot be deleted.']);
        }

        if ($role->users()->exists()) {
            return back()->withErrors(['role' => 'Reassign the users with this role before deleting it.']);
        }

        $role->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Role deleted.']);

        return back();
    }
}
