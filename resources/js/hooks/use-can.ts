import { usePage } from '@inertiajs/react';

/**
 * Permission seam for the UI. The server always re-checks authorization;
 * this only hides actions a user cannot perform.
 */
export function useCan(): (permission: string) => boolean {
    const { auth } = usePage().props;
    const user = auth?.user;
    const permissions = user?.permissions ?? [];

    return (permission: string): boolean => {
        if (!user) {
            return false;
        }

        return Boolean(user.is_admin) || permissions.includes(permission);
    };
}
