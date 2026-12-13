import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { FileText, Plus, Search } from 'lucide-react';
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
import type { ContentListItem, Paginated } from '@/types';

type Filters = {
    search: string;
    status: string;
    sort: string;
};

type Props = {
    pages: Paginated<ContentListItem>;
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

export default function PagesIndex({
    pages,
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

        if (next.sort && next.sort !== 'latest') {
            params.sort = next.sort;
        }

        router.get('/pages', params, {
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
            <Head title="Pages" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Pages"
                    description="Manage standalone pages such as home, about, and legal content."
                    actions={
                        can.create && (
                            <Button asChild>
                                <Link href="/pages/create">
                                    <Plus className="size-4" />
                                    New page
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

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search pages…"
                            className="pl-9"
                        />
                    </div>
                    <Select
                        value={filters.sort || 'latest'}
                        onValueChange={(value) => apply({ sort: value })}
                    >
                        <SelectTrigger className="w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="latest">Newest first</SelectItem>
                            <SelectItem value="oldest">Oldest first</SelectItem>
                            <SelectItem value="title">Title A–Z</SelectItem>
                            <SelectItem value="updated">
                                Recently updated
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {pages.data.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title={
                            filters.search || filters.status
                                ? 'No pages match your filters'
                                : 'No pages yet'
                        }
                        description={
                            filters.search || filters.status
                                ? 'Try a different search term or status.'
                                : 'Create your first page to get started.'
                        }
                        action={
                            can.create ? (
                                <Button asChild size="sm">
                                    <Link href="/pages/create">
                                        <Plus className="size-4" />
                                        New page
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
                                    <TableHead>Page</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Author</TableHead>
                                    <TableHead>Updated</TableHead>
                                    <TableHead className="w-10" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pages.data.map((page) => (
                                    <TableRow key={page.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="size-10 shrink-0 overflow-hidden rounded border bg-muted">
                                                    {page.featured_media ? (
                                                        <MediaThumb
                                                            media={
                                                                page.featured_media
                                                            }
                                                        />
                                                    ) : (
                                                        <div className="flex size-full items-center justify-center">
                                                            <FileText className="size-4 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    {page.can_edit ? (
                                                        <Link
                                                            href={`/pages/${page.id}/edit`}
                                                            className="block max-w-72 truncate font-medium hover:underline"
                                                        >
                                                            {page.title}
                                                        </Link>
                                                    ) : (
                                                        <span className="block max-w-72 truncate font-medium">
                                                            {page.title}
                                                        </span>
                                                    )}
                                                    <span className="block max-w-72 truncate text-xs text-muted-foreground">
                                                        /{page.slug}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge
                                                status={page.effective_status}
                                            />
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {page.author ?? '—'}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {formatDate(page.updated_at)}
                                        </TableCell>
                                        <TableCell>
                                            <ContentActions
                                                type="pages"
                                                item={page}
                                                canPublish={can.publish}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}

                <Pagination paginator={pages} />
            </div>
        </>
    );
}

PagesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Pages',
            href: '/pages',
        },
    ],
};
