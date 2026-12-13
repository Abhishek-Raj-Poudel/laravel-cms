import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Newspaper, Plus, Search } from 'lucide-react';
import { ContentActions } from '@/components/content-actions';
import { EmptyState } from '@/components/empty-state';
import { MediaThumb } from '@/components/media-thumb';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ContentListItem, Option, Paginated } from '@/types';

type Filters = {
    search: string;
    status: string;
    category: string;
    tag: string;
    sort: string;
};

type Props = {
    posts: Paginated<ContentListItem>;
    categories: Option[];
    tags: Option[];
    filters: Filters;
    counts: {
        total: number;
        published: number;
        draft: number;
        scheduled: number;
    };
    can: {
        create: boolean;
        publish: boolean;
    };
};

export default function PostsIndex({
    posts,
    categories,
    tags,
    filters,
    counts,
    can,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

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

    function apply(patch: Partial<Filters>) {
        const next = { ...filters, ...patch };
        const params: Record<string, string> = {};

        if (next.search) {
            params.search = next.search;
        }

        if (next.status) {
            params.status = next.status;
        }

        if (next.category) {
            params.category = String(next.category);
        }

        if (next.tag) {
            params.tag = String(next.tag);
        }

        if (next.sort && next.sort !== 'latest') {
            params.sort = next.sort;
        }

        router.get('/posts', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    const statusTabs = [
        { value: '', label: 'All', count: counts.total },
        { value: 'published', label: 'Published', count: counts.published },
        { value: 'draft', label: 'Drafts', count: counts.draft },
        { value: 'scheduled', label: 'Scheduled', count: counts.scheduled },
    ];

    return (
        <>
            <Head title="Posts" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Posts"
                    description="Write articles, organize them by taxonomy, and schedule publication."
                    actions={
                        can.create && (
                            <Button asChild>
                                <Link href="/posts/create">
                                    <Plus className="size-4" />
                                    New post
                                </Link>
                            </Button>
                        )
                    }
                />

                <div className="flex flex-wrap items-center gap-1 border-b pb-2">
                    {statusTabs.map((tab) => (
                        <Button
                            key={tab.value}
                            variant={
                                (filters.status ?? '') === tab.value
                                    ? 'secondary'
                                    : 'ghost'
                            }
                            size="sm"
                            onClick={() => apply({ status: tab.value })}
                            className="gap-1.5"
                        >
                            {tab.label}
                            <span
                                className={cn(
                                    'text-xs',
                                    (filters.status ?? '') === tab.value
                                        ? 'text-foreground'
                                        : 'text-muted-foreground',
                                )}
                            >
                                {tab.count}
                            </span>
                        </Button>
                    ))}
                </div>

                <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search posts…"
                            className="pl-9"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            value={String(filters.category || 'all')}
                            onValueChange={(value) =>
                                apply({
                                    category:
                                        value === 'all' ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger className="w-40">
                                <SelectValue placeholder="All categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    All categories
                                </SelectItem>
                                {categories.map((category) => (
                                    <SelectItem
                                        key={category.id}
                                        value={String(category.id)}
                                    >
                                        {category.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={String(filters.tag || 'all')}
                            onValueChange={(value) =>
                                apply({ tag: value === 'all' ? '' : value })
                            }
                        >
                            <SelectTrigger className="w-36">
                                <SelectValue placeholder="All tags" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All tags</SelectItem>
                                {tags.map((tag) => (
                                    <SelectItem
                                        key={tag.id}
                                        value={String(tag.id)}
                                    >
                                        {tag.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={filters.sort || 'latest'}
                            onValueChange={(value) => apply({ sort: value })}
                        >
                            <SelectTrigger className="w-40">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="latest">
                                    Newest first
                                </SelectItem>
                                <SelectItem value="oldest">
                                    Oldest first
                                </SelectItem>
                                <SelectItem value="title">
                                    Title A–Z
                                </SelectItem>
                                <SelectItem value="updated">
                                    Recently updated
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {posts.data.length === 0 ? (
                    <EmptyState
                        icon={Newspaper}
                        title={
                            filters.search ||
                            filters.status ||
                            filters.category ||
                            filters.tag
                                ? 'No posts match your filters'
                                : 'No posts yet'
                        }
                        description={
                            filters.search ||
                            filters.status ||
                            filters.category ||
                            filters.tag
                                ? 'Try adjusting the search or filters.'
                                : 'Write your first article to get started.'
                        }
                        action={
                            can.create ? (
                                <Button asChild size="sm">
                                    <Link href="/posts/create">
                                        <Plus className="size-4" />
                                        New post
                                    </Link>
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Post</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Author</TableHead>
                                    <TableHead>Published</TableHead>
                                    <TableHead>Updated</TableHead>
                                    <TableHead className="w-10" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {posts.data.map((post) => (
                                    <TableRow key={post.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="size-10 shrink-0 overflow-hidden rounded border bg-muted">
                                                    {post.featured_media ? (
                                                        <MediaThumb
                                                            media={
                                                                post.featured_media
                                                            }
                                                        />
                                                    ) : (
                                                        <div className="flex size-full items-center justify-center">
                                                            <Newspaper className="size-4 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    {post.can_edit ? (
                                                        <Link
                                                            href={`/posts/${post.id}/edit`}
                                                            className="block max-w-72 truncate font-medium hover:underline"
                                                        >
                                                            {post.title}
                                                        </Link>
                                                    ) : (
                                                        <span className="block max-w-72 truncate font-medium">
                                                            {post.title}
                                                        </span>
                                                    )}
                                                    <span className="block max-w-72 truncate text-xs text-muted-foreground">
                                                        {post.category ??
                                                            'Uncategorized'}
                                                        {post.tags &&
                                                        post.tags.length > 0
                                                            ? ` · ${post.tags.join(', ')}`
                                                            : ''}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge
                                                status={post.effective_status}
                                            />
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {post.author ?? '—'}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {formatDate(post.published_at)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {formatDate(post.updated_at)}
                                        </TableCell>
                                        <TableCell>
                                            <ContentActions
                                                type="posts"
                                                item={post}
                                                canPublish={can.publish}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}

                <Pagination paginator={posts} />
            </div>
        </>
    );
}

PostsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Posts',
            href: '/posts',
        },
    ],
};
