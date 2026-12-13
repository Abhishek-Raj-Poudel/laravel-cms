import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Lock, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { PermissionItem, RoleItem } from '@/types';

type Props = {
    roles: RoleItem[];
    permissionGroups: Record<string, PermissionItem[]>;
    can: { manage: boolean };
};

function RoleDialog({
    open,
    onOpenChange,
    role,
    permissionGroups,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    role: RoleItem | null;
    permissionGroups: Record<string, PermissionItem[]>;
}) {
    const form = useForm({
        name: '',
        description: '',
        permissions: [] as number[],
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.setData({
            name: role?.name ?? '',
            description: role?.description ?? '',
            permissions: role?.permissions ?? [],
        });
        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, role]);

    function toggle(id: number) {
        form.setData(
            'permissions',
            form.data.permissions.includes(id)
                ? form.data.permissions.filter((item) => item !== id)
                : [...form.data.permissions, id],
        );
    }

    function toggleGroup(permissions: PermissionItem[]) {
        const ids = permissions.map((permission) => permission.id);
        const allSelected = ids.every((id) =>
            form.data.permissions.includes(id),
        );

        form.setData(
            'permissions',
            allSelected
                ? form.data.permissions.filter((id) => !ids.includes(id))
                : Array.from(new Set([...form.data.permissions, ...ids])),
        );
    }

    function submit() {
        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (role) {
            form.patch(`/settings/roles/${role.id}`, options);
        } else {
            form.post('/settings/roles', options);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {role ? 'Edit role' : 'New role'}
                    </DialogTitle>
                    <DialogDescription>
                        Permissions determine what members of this role can do.
                    </DialogDescription>
                </DialogHeader>

                <form
                    className="grid gap-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit();
                    }}
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="role-name">Name</Label>
                        <Input
                            id="role-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="role-description">Description</Label>
                        <Input
                            id="role-description"
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData(
                                    'description',
                                    event.target.value,
                                )
                            }
                        />
                        <InputError message={form.errors.description} />
                    </div>

                    <div className="grid gap-3">
                        <Label>Permissions</Label>
                        {Object.entries(permissionGroups).map(
                            ([group, permissions]) => (
                                <div
                                    key={group}
                                    className="rounded-md border"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            toggleGroup(permissions)
                                        }
                                        className="flex w-full items-center justify-between border-b bg-muted/40 px-3 py-2 text-left"
                                    >
                                        <span className="text-sm font-medium capitalize">
                                            {group}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            Toggle all
                                        </span>
                                    </button>
                                    <div className="grid gap-1.5 p-3 sm:grid-cols-2">
                                        {permissions.map((permission) => (
                                            <label
                                                key={permission.id}
                                                className="flex items-start gap-2 text-sm"
                                            >
                                                <Checkbox
                                                    checked={form.data.permissions.includes(
                                                        permission.id,
                                                    )}
                                                    onCheckedChange={() =>
                                                        toggle(permission.id)
                                                    }
                                                    className="mt-0.5"
                                                />
                                                <span>
                                                    {permission.name}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            ),
                        )}
                        <InputError message={form.errors.permissions} />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {role ? 'Save role' : 'Create role'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function RolesSettings({
    roles,
    permissionGroups,
    can,
}: Props) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<RoleItem | null>(null);
    const pageErrors = usePage().props.errors as Record<string, string>;

    const permissionNames = new Map(
        Object.values(permissionGroups)
            .flat()
            .map((permission) => [permission.id, permission.slug]),
    );

    return (
        <>
            <Head title="Roles" />
            <div className="space-y-5">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Roles</h2>
                        <p className="text-sm text-muted-foreground">
                            Bundle permissions and assign them to your team.
                        </p>
                    </div>
                    {can.manage && (
                        <Button
                            size="sm"
                            onClick={() => {
                                setEditing(null);
                                setDialogOpen(true);
                            }}
                        >
                            <Plus className="size-4" />
                            New role
                        </Button>
                    )}
                </div>

                {pageErrors.role && (
                    <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        {pageErrors.role}
                    </p>
                )}

                <div className="grid gap-3">
                    {roles.map((role) => (
                        <div
                            key={role.id}
                            className="rounded-lg border p-4"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-medium">
                                            {role.name}
                                        </h3>
                                        {role.is_system && (
                                            <Badge
                                                variant="secondary"
                                                className="gap-1 font-normal"
                                            >
                                                <Lock className="size-3" />
                                                System
                                            </Badge>
                                        )}
                                    </div>
                                    {role.description && (
                                        <p className="mt-0.5 text-sm text-muted-foreground">
                                            {role.description}
                                        </p>
                                    )}
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <span className="mr-1 text-xs text-muted-foreground">
                                        {role.users_count} user
                                        {role.users_count === 1 ? '' : 's'}
                                    </span>
                                    {can.manage && !role.is_system && (
                                        <>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8"
                                                onClick={() => {
                                                    setEditing(role);
                                                    setDialogOpen(true);
                                                }}
                                                title="Edit role"
                                            >
                                                <Pencil className="size-4" />
                                            </Button>
                                            <ConfirmDialog
                                                trigger={
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8"
                                                        title="Delete role"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                }
                                                title={`Delete “${role.name}”?`}
                                                description="Reassign the users with this role first. This cannot be undone."
                                                onConfirm={() =>
                                                    router.delete(
                                                        `/settings/roles/${role.id}`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            />
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-1">
                                {role.permissions.length === 0 ? (
                                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <ShieldCheck className="size-3.5" />
                                        No permissions assigned
                                    </span>
                                ) : (
                                    role.permissions.map((id) => (
                                        <Badge
                                            key={id}
                                            variant="outline"
                                            className={cn(
                                                'font-mono text-[10px] font-normal',
                                            )}
                                        >
                                            {permissionNames.get(id) ??
                                                `permission:${id}`}
                                        </Badge>
                                    ))
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <RoleDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                role={editing}
                permissionGroups={permissionGroups}
            />
        </>
    );
}

RolesSettings.layout = {
    breadcrumbs: [{ title: 'Settings', href: '/settings/roles' }],
};
