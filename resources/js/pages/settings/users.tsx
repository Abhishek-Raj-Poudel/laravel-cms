import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import type { Paginated, UserItem } from '@/types';

type RoleOption = { id: number; name: string; slug: string };

type Props = {
    users: Paginated<UserItem>;
    roles: RoleOption[];
    filters: { search: string; role: string | number };
    can: { manage: boolean };
};

function UserDialog({
    open,
    onOpenChange,
    user,
    roles,
    errors,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: UserItem | null;
    roles: RoleOption[];
    errors: Record<string, string>;
}) {
    const form = useForm({
        name: '',
        email: '',
        role_id: '',
        is_active: true,
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.setData({
            name: user?.name ?? '',
            email: user?.email ?? '',
            role_id: user?.role ? String(user.role.id) : '',
            is_active: user?.is_active ?? true,
            password: '',
            password_confirmation: '',
        });
        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, user]);

    function submit() {
        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (user) {
            form.patch(`/settings/users/${user.id}`, options);
        } else {
            form.post('/settings/users', options);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {user ? 'Edit user' : 'Add user'}
                    </DialogTitle>
                    <DialogDescription>
                        Users sign in to the CMS with the role assigned here.
                    </DialogDescription>
                </DialogHeader>

                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit();
                    }}
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="user-name">Name</Label>
                        <Input
                            id="user-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="user-email">Email</Label>
                        <Input
                            id="user-email"
                            type="email"
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                        />
                        <InputError message={form.errors.email} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Role</Label>
                        <Select
                            value={form.data.role_id}
                            onValueChange={(value) =>
                                form.setData('role_id', value)
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                                {roles.map((role) => (
                                    <SelectItem
                                        key={role.id}
                                        value={String(role.id)}
                                    >
                                        {role.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.role_id} />
                    </div>

                    <div className="flex items-center justify-between rounded-md border px-3 py-2">
                        <div>
                            <p className="text-sm font-medium">Active</p>
                            <p className="text-xs text-muted-foreground">
                                Inactive users cannot sign in.
                            </p>
                        </div>
                        <Switch
                            checked={form.data.is_active}
                            onCheckedChange={(checked) =>
                                form.setData('is_active', checked)
                            }
                        />
                    </div>
                    <InputError message={form.errors.is_active} />

                    <div className="grid gap-1.5">
                        <Label htmlFor="user-password">
                            {user ? 'New password' : 'Password'}
                        </Label>
                        <Input
                            id="user-password"
                            type="password"
                            value={form.data.password}
                            onChange={(event) =>
                                form.setData('password', event.target.value)
                            }
                            placeholder={
                                user
                                    ? 'Leave empty to keep the current password'
                                    : ''
                            }
                            autoComplete="new-password"
                        />
                        <InputError message={form.errors.password} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="user-password-confirmation">
                            Confirm password
                        </Label>
                        <Input
                            id="user-password-confirmation"
                            type="password"
                            value={form.data.password_confirmation}
                            onChange={(event) =>
                                form.setData(
                                    'password_confirmation',
                                    event.target.value,
                                )
                            }
                            autoComplete="new-password"
                        />
                    </div>

                    {errors.user && (
                        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                            {errors.user}
                        </p>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {user ? 'Save user' : 'Create user'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function UsersSettings({
    users,
    roles,
    filters,
    can,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<UserItem | null>(null);
    const pageErrors = usePage().props.errors as Record<string, string>;

    useEffect(() => {
        setSearch(filters.search ?? '');
    }, [filters.search]);

    useEffect(() => {
        if (search === (filters.search ?? '')) {
            return;
        }

        const timeout = window.setTimeout(() => {
            apply({ search });
        }, 350);

        return () => window.clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    function apply(patch: { search?: string; role?: string }) {
        const params: Record<string, string> = {};

        if (patch.search ?? filters.search) {
            params.search = patch.search ?? String(filters.search);
        }

        if (patch.role ?? filters.role) {
            params.role = String(patch.role ?? filters.role);
        }

        router.get('/settings/users', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    return (
        <>
            <Head title="Users" />
            <div className="space-y-5">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Users</h2>
                        <p className="text-sm text-muted-foreground">
                            Team members and the roles that control what they
                            can do.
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
                            Add user
                        </Button>
                    )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search by name or email…"
                            className="pl-9"
                        />
                    </div>
                    <Select
                        value={String(filters.role || 'all')}
                        onValueChange={(value) =>
                            apply({ role: value === 'all' ? '' : value })
                        }
                    >
                        <SelectTrigger className="w-44">
                            <SelectValue placeholder="All roles" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All roles</SelectItem>
                            {roles.map((role) => (
                                <SelectItem
                                    key={role.id}
                                    value={String(role.id)}
                                >
                                    {role.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {pageErrors.user && (
                    <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        {pageErrors.user}
                    </p>
                )}

                {users.data.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="No users found"
                        description="Adjust the filters or add a new team member."
                    />
                ) : (
                    <div className="rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>User</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>2FA</TableHead>
                                    <TableHead>Added</TableHead>
                                    {can.manage && (
                                        <TableHead className="w-20" />
                                    )}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.data.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <p className="font-medium">
                                                {user.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {user.email}
                                            </p>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {user.role?.name ?? '—'}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className={
                                                    user.is_active
                                                        ? 'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                                                        : 'border-transparent bg-muted text-muted-foreground'
                                                }
                                            >
                                                {user.is_active
                                                    ? 'Active'
                                                    : 'Inactive'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {user.two_factor_enabled
                                                ? 'Enabled'
                                                : '—'}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {formatDate(user.created_at)}
                                        </TableCell>
                                        {can.manage && (
                                            <TableCell>
                                                <div className="flex justify-end gap-0.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8"
                                                        onClick={() => {
                                                            setEditing(user);
                                                            setDialogOpen(
                                                                true,
                                                            );
                                                        }}
                                                        title="Edit user"
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>
                                                    <ConfirmDialog
                                                        trigger={
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8"
                                                                title="Delete user"
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        }
                                                        title={`Delete ${user.name}?`}
                                                        description="The account is removed permanently. Their content stays."
                                                        onConfirm={() =>
                                                            router.delete(
                                                                `/settings/users/${user.id}`,
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            )
                                                        }
                                                    />
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}

                <Pagination paginator={users} />
            </div>

            <UserDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                user={editing}
                roles={roles}
                errors={pageErrors}
            />
        </>
    );
}

UsersSettings.layout = {
    breadcrumbs: [{ title: 'Settings', href: '/settings/users' }],
};
