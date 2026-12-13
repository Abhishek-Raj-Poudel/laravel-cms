import { Link, usePage } from '@inertiajs/react';
import {
    FileText,
    FolderTree,
    Images,
    LayoutDashboard,
    Newspaper,
    Settings,
    ShieldCheck,
    Tags,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCan } from '@/hooks/use-can';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const can = useCan();
    const { settings } = usePage().props as {
        settings?: { site_name?: string };
    };

    const overview: NavItem[] = [
        {
            title: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
        },
    ];

    const content: NavItem[] = [];

    if (can('pages.view')) {
        content.push({ title: 'Pages', href: '/pages', icon: FileText });
    }

    if (can('posts.view')) {
        content.push({ title: 'Posts', href: '/posts', icon: Newspaper });
    }

    if (can('posts.view') || can('taxonomy.manage')) {
        content.push(
            { title: 'Categories', href: '/categories', icon: FolderTree },
            { title: 'Tags', href: '/tags', icon: Tags },
        );
    }

    if (can('media.view')) {
        content.push({ title: 'Media', href: '/media', icon: Images });
    }

    const administration: NavItem[] = [];

    if (can('users.manage')) {
        administration.push({
            title: 'Users',
            href: '/settings/users',
            icon: Users,
        });
    }

    if (can('roles.manage')) {
        administration.push({
            title: 'Roles',
            href: '/settings/roles',
            icon: ShieldCheck,
        });
    }

    if (can('settings.manage')) {
        administration.push({
            title: 'Settings',
            href: '/settings/general',
            icon: Settings,
        });
    }

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={overview} label="Overview" />
                {content.length > 0 && (
                    <NavMain items={content} label="Content" />
                )}
                {administration.length > 0 && (
                    <NavMain items={administration} label="Administration" />
                )}
                {settings?.site_name && (
                    <p className="mt-auto px-4 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                        {settings.site_name}
                    </p>
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
