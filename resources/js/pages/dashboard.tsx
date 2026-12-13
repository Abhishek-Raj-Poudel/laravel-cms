import { Head, Link } from '@inertiajs/react';
import {
    CalendarClock,
    FileText,
    Images,
    Newspaper,
    Plus,
    Upload,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaThumb } from '@/components/media-thumb';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import type { MediaItem } from '@/types';

type Stats = {
    pages: { total: number; published: number; draft: number };
    posts: {
        total: number;
        published: number;
        draft: number;
        scheduled: number;
    };
    media: { total: number; storage: string };
};

type ActivityItem = {
    id: number;
    event: string;
    description: string | null;
    user: string | null;
    created_at: string | null;
    created_at_human: string | null;
};

type ScheduledPost = {
    id: number;
    title: string;
    published_at: string | null;
    author: string | null;
    category: string | null;
};

type Props = {
    stats: Stats;
    recentMedia: MediaItem[];
    recentActivity: ActivityItem[];
    scheduledPosts: ScheduledPost[];
    can: {
        createPages: boolean;
        createPosts: boolean;
        uploadMedia: boolean;
        manageUsers: boolean;
        manageSettings: boolean;
        viewActivity: boolean;
    };
};

function Stat({
    label,
    value,
    hint,
}: {
    label: string;
    value: number | string;
    hint?: string;
}) {
    return (
        <div className="flex flex-col gap-1 px-4 py-3 first:pl-0 last:pr-0">
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {label}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            {hint && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
        </div>
    );
}

export default function Dashboard({
    stats,
    recentMedia,
    recentActivity,
    scheduledPosts,
    can,
}: Props) {
    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Dashboard"
                    description="An overview of your content, library, and recent activity."
                    actions={
                        <>
                            {can.uploadMedia && (
                                <Button variant="outline" asChild>
                                    <Link href="/media">
                                        <Upload className="size-4" />
                                        Media library
                                    </Link>
                                </Button>
                            )}
                            {can.createPosts && (
                                <Button variant="outline" asChild>
                                    <Link href="/posts/create">
                                        <Plus className="size-4" />
                                        New post
                                    </Link>
                                </Button>
                            )}
                            {can.createPages && (
                                <Button asChild>
                                    <Link href="/pages/create">
                                        <Plus className="size-4" />
                                        New page
                                    </Link>
                                </Button>
                            )}
                        </>
                    }
                />

                <dl className="grid grid-cols-2 divide-x divide-border rounded-lg border sm:grid-cols-3 lg:grid-cols-6">
                    <Stat
                        label="Pages"
                        value={stats.pages.total}
                        hint={`${stats.pages.published} published · ${stats.pages.draft} draft`}
                    />
                    <Stat
                        label="Posts"
                        value={stats.posts.total}
                        hint={`${stats.posts.published} published · ${stats.posts.draft} draft`}
                    />
                    <Stat
                        label="Scheduled"
                        value={stats.posts.scheduled}
                        hint="Posts pending publish"
                    />
                    <Stat
                        label="Media"
                        value={stats.media.total}
                        hint="Assets in library"
                    />
                    <Stat label="Storage" value={stats.media.storage} />
                </dl>

                <div className="grid gap-6 lg:grid-cols-3">
                    <section className="lg:col-span-2">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-sm font-semibold">
                                Recent media
                            </h2>
                            <Button
                                variant="link"
                                size="sm"
                                className="h-auto p-0"
                                asChild
                            >
                                <Link href="/media">View library</Link>
                            </Button>
                        </div>

                        {recentMedia.length === 0 ? (
                            <EmptyState
                                icon={Images}
                                title="No media yet"
                                description="Upload images and files to build your library."
                                action={
                                    can.uploadMedia ? (
                                        <Button size="sm" asChild>
                                            <Link href="/media">
                                                <Upload className="size-4" />
                                                Upload media
                                            </Link>
                                        </Button>
                                    ) : undefined
                                }
                            />
                        ) : (
                            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                                {recentMedia.map((media) => (
                                    <Link
                                        key={media.id}
                                        href="/media"
                                        className="group overflow-hidden rounded-md border"
                                    >
                                        <div className="aspect-square overflow-hidden bg-muted">
                                            <MediaThumb
                                                media={media}
                                                className="transition-transform duration-200 group-hover:scale-[1.02]"
                                            />
                                        </div>
                                        <p className="truncate px-2 py-1.5 text-xs text-muted-foreground">
                                            {media.display_name}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        )}

                        <div className="mt-6">
                            <h2 className="mb-3 text-sm font-semibold">
                                Scheduled posts
                            </h2>
                            {scheduledPosts.length === 0 ? (
                                <p className="rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
                                    Nothing scheduled. Posts set to publish in
                                    the future appear here.
                                </p>
                            ) : (
                                <ul className="divide-y rounded-lg border">
                                    {scheduledPosts.map((post) => (
                                        <li
                                            key={post.id}
                                            className="flex items-center gap-3 px-4 py-3"
                                        >
                                            <CalendarClock className="size-4 shrink-0 text-muted-foreground" />
                                            <div className="min-w-0 flex-1">
                                                <Link
                                                    href={`/posts/${post.id}/edit`}
                                                    className="block truncate text-sm font-medium hover:underline"
                                                >
                                                    {post.title}
                                                </Link>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {post.category ??
                                                        'Uncategorized'}
                                                    {post.author
                                                        ? ` · ${post.author}`
                                                        : ''}
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-xs text-muted-foreground">
                                                {formatDateTime(
                                                    post.published_at,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </section>

                    <section>
                        {can.viewActivity && (
                            <>
                                <h2 className="mb-3 text-sm font-semibold">
                                    Recent activity
                                </h2>
                                {recentActivity.length === 0 ? (
                                    <p className="rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
                                        Activity will appear here as your team
                                        works.
                                    </p>
                                ) : (
                                    <ol className="divide-y rounded-lg border">
                                        {recentActivity.map((activity) => (
                                            <li
                                                key={activity.id}
                                                className="px-4 py-3"
                                            >
                                                <p className="text-sm">
                                                    {activity.description ??
                                                        activity.event}
                                                </p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    {activity.user ?? 'System'}{' '}
                                                    ·{' '}
                                                    {activity.created_at_human ??
                                                        formatDateTime(
                                                            activity.created_at,
                                                        )}
                                                </p>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </>
                        )}

                        <div className="mt-6 grid gap-2 rounded-lg border px-4 py-3 text-sm">
                            <p className="font-medium">Quick actions</p>
                            {can.createPages && (
                                <Link
                                    href="/pages/create"
                                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
                                >
                                    <FileText className="size-4" />
                                    Create a page
                                </Link>
                            )}
                            {can.createPosts && (
                                <Link
                                    href="/posts/create"
                                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
                                >
                                    <Newspaper className="size-4" />
                                    Write a post
                                </Link>
                            )}
                            {can.manageSettings && (
                                <Link
                                    href="/settings/general"
                                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
                                >
                                    <FileText className="size-4" />
                                    Update site settings
                                </Link>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: '/dashboard',
        },
    ],
};
