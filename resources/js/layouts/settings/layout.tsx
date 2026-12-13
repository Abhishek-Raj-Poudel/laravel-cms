import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCan } from '@/hooks/use-can';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import type { NavItem } from '@/types';

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const can = useCan();

    const navItems: NavItem[] = [];

    if (can('settings.manage')) {
        navItems.push(
            { title: 'General', href: '/settings/general', icon: null },
            { title: 'Media', href: '/settings/media', icon: null },
        );
    }

    if (can('users.manage')) {
        navItems.push({
            title: 'Users',
            href: '/settings/users',
            icon: null,
        });
    }

    if (can('roles.manage')) {
        navItems.push({
            title: 'Roles',
            href: '/settings/roles',
            icon: null,
        });
    }

    const accountItems: NavItem[] = [
        { title: 'Profile', href: '/settings/profile', icon: null },
        { title: 'Security', href: '/settings/security', icon: null },
        { title: 'Appearance', href: '/settings/appearance', icon: null },
    ];

    return (
        <div className="px-4 py-6">
            <Heading
                title="Settings"
                description="Manage the CMS and your account preferences"
            />

            <div className="flex flex-col lg:flex-row lg:space-x-12">
                <aside className="w-full max-w-xl lg:w-56">
                    <nav className="flex flex-col space-y-1">
                        {navItems.map((item) => (
                            <Button
                                key={item.title}
                                variant="ghost"
                                size="sm"
                                asChild
                                className={cn(
                                    'w-full justify-start',
                                    isCurrentOrParentUrl(item.href) &&
                                        'bg-muted font-medium',
                                )}
                            >
                                <Link href={toUrl(item.href)} prefetch>
                                    {item.title}
                                </Link>
                            </Button>
                        ))}

                        {navItems.length > 0 && (
                            <Separator className="my-2" />
                        )}

                        <p className="px-3 pt-1 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            Account
                        </p>

                        {accountItems.map((item) => (
                            <Button
                                key={item.title}
                                variant="ghost"
                                size="sm"
                                asChild
                                className={cn(
                                    'w-full justify-start',
                                    isCurrentOrParentUrl(item.href) &&
                                        'bg-muted font-medium',
                                )}
                            >
                                <Link href={toUrl(item.href)} prefetch>
                                    {item.title}
                                </Link>
                            </Button>
                        ))}
                    </nav>
                </aside>

                <Separator className="my-6 lg:hidden" />

                <div className="flex-1 md:max-w-2xl">
                    <section className="max-w-xl space-y-6">{children}</section>
                </div>
            </div>
        </div>
    );
}
