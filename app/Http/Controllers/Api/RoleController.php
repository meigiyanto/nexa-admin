<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Role::query()->with('permissions:id,name')->where('guard_name', 'web')->orderBy('name')->paginate(100)
        );
    }

    public function show(Role $role): JsonResponse
    {
        abort_unless($role->guard_name === 'web', 404);

        return response()->json($role->load('permissions:id,name'));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9_-]+$/', Rule::unique('roles')->where('guard_name', 'web')],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', 'distinct', Rule::exists('permissions', 'name')->where('guard_name', 'web')],
        ]);

        $role = DB::transaction(function () use ($request, $validated): Role {
            $this->ensureCanGrantPermissions($request, $validated['permissions'] ?? []);

            $role = Role::create(['name' => $validated['name'], 'guard_name' => 'web']);
            $permissions = Permission::query()
                ->where('guard_name', 'web')
                ->whereIn('name', $validated['permissions'] ?? [])
                ->get();

            abort_if($permissions->count() !== count($validated['permissions'] ?? []), 422, 'One or more permissions are invalid.');
            $role->syncPermissions($permissions);

            return $role;
        });

        return response()->json($role->load('permissions:id,name'), 201);
    }

    public function update(Request $request, Role $role): JsonResponse
    {
        abort_unless($role->guard_name === 'web', 404);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100', 'regex:/^[a-z0-9_-]+$/', Rule::unique('roles')->where('guard_name', 'web')->ignore($role->id)],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', 'distinct', Rule::exists('permissions', 'name')->where('guard_name', 'web')],
        ]);

        $updatedRole = DB::transaction(function () use ($request, $role, $validated): Role {
            $lockedRole = Role::query()->where('guard_name', 'web')->lockForUpdate()->findOrFail($role->id);
            abort_if($lockedRole->name === 'admin', 403, 'The admin role is protected.');
            abort_if(
                in_array($lockedRole->name, ['admin', 'editor', 'viewer'], true) && $validated['name'] !== $lockedRole->name,
                403,
                'Built-in role names cannot be changed.'
            );

            if (array_key_exists('permissions', $validated)) {
                $this->ensureCanGrantPermissions($request, $validated['permissions']);
                $permissions = Permission::query()
                    ->where('guard_name', 'web')
                    ->whereIn('name', $validated['permissions'])
                    ->get();

                abort_if($permissions->count() !== count($validated['permissions']), 422, 'One or more permissions are invalid.');
                $lockedRole->syncPermissions($permissions);
            }

            $lockedRole->update(['name' => $validated['name']]);

            return $lockedRole;
        });

        return response()->json($updatedRole->fresh()->load('permissions:id,name'));
    }

    private function ensureCanGrantPermissions(Request $request, array $permissionNames): void
    {
        $actorPermissions = $request->user()->getAllPermissions()->pluck('name');

        abort_if(
            collect($permissionNames)->diff($actorPermissions)->isNotEmpty(),
            403,
            'You cannot grant permissions that you do not have.'
        );
    }

    public function destroy(Role $role): JsonResponse
    {
        abort_unless($role->guard_name === 'web', 404);

        $deleted = DB::transaction(function () use ($role): bool {
            $lockedRole = Role::query()->where('guard_name', 'web')->lockForUpdate()->findOrFail($role->id);
            abort_if(in_array($lockedRole->name, ['admin', 'editor', 'viewer'], true), 403, 'Built-in roles cannot be deleted.');

            $isAssigned = DB::table('model_has_roles')->where('role_id', $lockedRole->id)->exists();

            if ($isAssigned) {
                return false;
            }

            $lockedRole->delete();

            return true;
        });

        if (! $deleted) {
            return response()->json(['message' => 'This role is assigned to users and cannot be deleted.'], 422);
        }

        return response()->json(['message' => 'Role deleted successfully.']);
    }
}
