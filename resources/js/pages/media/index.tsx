import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import {
    CheckSquare,
    FolderPlus,
    Grid3X3,
    Images,
    List,
    Pencil,
    Plus,
    Search,
    Trash2,
    Upload,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { MediaCollectionDialog } from '@/components/media/media-collection-dialog';
import { MediaDetailDialog } from '@/components/media/media-detail-dialog';
import { MediaFolderDialog } from '@/components/media/media-folder-dialog';
import { MediaThumb } from '@/components/media-thumb';
import { MediaUploadDialog } from '@/components/media-upload-dialog';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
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
import { Label } from '@/components/ui/label';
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
import type {
    MediaCollectionRef,
    MediaFolderNode,
    MediaItem,
    MediaLimits,
    MediaTagRef,
    Paginated,
} from '@/types';

type Filters = {
    search: string;
    type: string;
    folder: string;
    tag: string;
    collection: string;
    from: string;
    to: string;
    sort: string;
};

type Props = {
    media: Paginated<MediaItem>;
    folders: MediaFolderNode[];
    tags: MediaTagRef[];
    collections: MediaCollectionRef[];
    filters: Filters;
    counts: {
        all: number;
        uncategorized: number;
        image: number;
        video: number;
        document: number;
    };
    limits: MediaLimits;
    can: {
        upload: boolean;
        update: boolean;
        delete: boolean;
        organize: boolean;
    };
};

export default function MediaIndex({
    media,
    folders,
    tags,
    collections,
    filters,
    counts,
    limits,
    can,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [view, setView] = useState<'grid' | 'list'>('grid');
    const [selected, setSelected] = useState<number[]>([]);
    const [active, setActive] = useState<MediaItem | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);
    const [uploadOpen, setUploadOpen] = useState(false);
    const [folderDialogOpen, setFolderDialogOpen] = useState(false);
    const [editingFolder, setEditingFolder] =
        useState<MediaFolderNode | null>(null);
    const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
    const [editingCollection, setEditingCollection] =
        useState<MediaCollectionRef | null>(null);
    const [moveOpen, setMoveOpen] = useState(false);
    const [moveFolder, setMoveFolder] = useState('');
    const page = usePage();

    const pageErrors = page.props.errors as
        | Record<string, string>
        | undefined;

    const folderNames = useMemo(
        () => new Map(folders.map((folder) => [folder.id, folder.name])),
        [folders],
    );

    useEffect(() => {
        setSearch(filters.search ?? '');
    }, [filters.search]);

    useEffect(() => {
        setSelected([]);
    }, [media.current_page, filters.folder, filters.type, filters.sort]);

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

        if (next.type) {
            params.type = next.type;
        }

        if (next.folder && next.folder !== 'all') {
            params.folder = next.folder;
        }

        if (next.tag) {
            params.tag = next.tag;
        }

        if (next.collection) {
            params.collection = next.collection;
        }

        if (next.sort && next.sort !== 'newest') {
            params.sort = next.sort;
        }

        router.get('/media', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function openDetail(item: MediaItem) {
        setActive(item);
        setDetailOpen(true);
    }

    function toggleSelected(id: number) {
        setSelected((current) =>
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id],
        );
    }

    const pageIds = media.data.map((item) => item.id);
    const allSelected =
        pageIds.length > 0 && pageIds.every((id) => selected.includes(id));

    function toggleAll() {
        setSelected(allSelected ? [] : pageIds);
    }

    function bulkMove() {
        router.post(
            '/media/bulk',
            {
                action: 'move',
                ids: selected,
                folder_id: moveFolder ? Number(moveFolder) : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setMoveOpen(false);
                    setSelected([]);
                },
            },
        );
    }

    function refresh() {
        router.reload({ only: ['media', 'folders', 'counts'] });
    }

    const foldersForRail = folders;

    return (
        <>
            <Head title="Media library" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Media library"
                    description="Upload, organize, and reuse assets across pages and posts."
                    actions={
                        <>
                            {can.organize && (
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setEditingFolder(null);
                                        setFolderDialogOpen(true);
                                    }}
                                >
                                    <FolderPlus className="size-4" />
                                    New folder
                                </Button>
                            )}
                            {can.upload && (
                                <Button onClick={() => setUploadOpen(true)}>
                                    <Upload className="size-4" />
                                    Upload
                                </Button>
                            )}
                        </>
                    }
                />

                {pageErrors?.folder && (
                    <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        {pageErrors.folder}
                    </p>
                )}
                {pageErrors?.media && (
                    <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                        {pageErrors.media}
                    </p>
                )}

                <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
                    <aside className="space-y-4">
                        <nav className="space-y-0.5">
                            <button
                                type="button"
                                onClick={() => apply({ folder: 'all' })}
                                className={cn(
                                    'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
                                    filters.folder === 'all' &&
                                        'bg-muted font-medium',
                                )}
                            >
                                <span className="flex items-center gap-2">
                                    <Images className="size-4" />
                                    All media
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {counts.all}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    apply({ folder: 'uncategorized' })
                                }
                                className={cn(
                                    'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
                                    filters.folder === 'uncategorized' &&
                                        'bg-muted font-medium',
                                )}
                            >
                                <span>Uncategorized</span>
                                <span className="text-xs text-muted-foreground">
                                    {counts.uncategorized}
                                </span>
                            </button>
                        </nav>

                        <div className="space-y-1">
                            <p className="px-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                Folders
                            </p>
                            {foldersForRail.length === 0 ? (
                                <p className="px-2.5 text-xs text-muted-foreground">
                                    No folders yet.
                                </p>
                            ) : (
                                foldersForRail.map((folder) => (
                                    <div
                                        key={folder.id}
                                        className={cn(
                                            'group flex items-center rounded-md pr-1 transition-colors hover:bg-muted',
                                            filters.folder ===
                                                String(folder.id) &&
                                                'bg-muted font-medium',
                                        )}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                apply({
                                                    folder: String(folder.id),
                                                })
                                            }
                                            className="flex min-w-0 flex-1 items-center justify-between py-1.5 text-sm"
                                            style={{
                                                paddingLeft: `${folder.depth * 12 + 10}px`,
                                            }}
                                        >
                                            <span className="truncate">
                                                {folder.name}
                                            </span>
                                            <span className="ml-2 text-xs text-muted-foreground">
                                                {folder.media_count}
                                            </span>
                                        </button>
                                        {can.organize && (
                                            <span className="flex items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-6"
                                                    onClick={() => {
                                                        setEditingFolder(
                                                            folder,
                                                        );
                                                        setFolderDialogOpen(
                                                            true,
                                                        );
                                                    }}
                                                    title="Rename folder"
                                                >
                                                    <Pencil className="size-3" />
                                                </Button>
                                                <ConfirmDialog
                                                    trigger={
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-6"
                                                            title="Delete folder"
                                                        >
                                                            <Trash2 className="size-3" />
                                                        </Button>
                                                    }
                                                    title={`Delete “${folder.name}”?`}
                                                    description="Only empty folders without child folders can be deleted."
                                                    onConfirm={() =>
                                                        router.delete(
                                                            `/media/folders/${folder.id}`,
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                />
                                            </span>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="space-y-1 border-t pt-3">
                            <p className="px-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                Types
                            </p>
                            {(
                                [
                                    ['image', 'Images', counts.image],
                                    ['video', 'Videos', counts.video],
                                    [
                                        'document',
                                        'Documents',
                                        counts.document,
                                    ],
                                ] as const
                            ).map(([value, label, count]) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() =>
                                        apply({
                                            type:
                                                filters.type === value
                                                    ? ''
                                                    : value,
                                        })
                                    }
                                    className={cn(
                                        'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
                                        filters.type === value &&
                                            'bg-muted font-medium',
                                    )}
                                >
                                    <span>{label}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {count}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {tags.length > 0 && (
                            <div className="space-y-1 border-t pt-3">
                                <p className="px-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    Tags
                                </p>
                                <div className="flex flex-wrap gap-1 px-1">
                                    {tags.map((tag) => (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() =>
                                                apply({
                                                    tag:
                                                        filters.tag ===
                                                        String(tag.id)
                                                            ? ''
                                                            : String(tag.id),
                                                })
                                            }
                                        >
                                            <Badge
                                                variant={
                                                    filters.tag ===
                                                    String(tag.id)
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                className="cursor-pointer font-normal"
                                            >
                                                {tag.name}
                                            </Badge>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="space-y-1 border-t pt-3">
                            <div className="flex items-center justify-between pr-1 pl-2.5">
                                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    Collections
                                </p>
                                {can.organize && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-6"
                                        title="New collection"
                                        onClick={() => {
                                            setEditingCollection(null);
                                            setCollectionDialogOpen(true);
                                        }}
                                    >
                                        <Plus className="size-3.5" />
                                    </Button>
                                )}
                            </div>
                            {collections.length === 0 ? (
                                <p className="px-2.5 text-xs text-muted-foreground">
                                    No collections yet.
                                </p>
                            ) : (
                                collections.map((collection) => (
                                    <div
                                        key={collection.id}
                                        className={cn(
                                            'group flex items-center rounded-md pr-1 transition-colors hover:bg-muted',
                                            filters.collection ===
                                                String(collection.id) &&
                                                'bg-muted font-medium',
                                        )}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                apply({
                                                    collection:
                                                        filters.collection ===
                                                        String(collection.id)
                                                            ? ''
                                                            : String(
                                                                  collection.id,
                                                              ),
                                                })
                                            }
                                            className="flex min-w-0 flex-1 items-center justify-between px-2.5 py-1.5 text-sm"
                                        >
                                            <span className="truncate">
                                                {collection.name}
                                            </span>
                                            <span className="ml-2 text-xs text-muted-foreground">
                                                {collection.media_count ?? 0}
                                            </span>
                                        </button>
                                        {can.organize && (
                                            <span className="flex items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-6"
                                                    title="Edit collection"
                                                    onClick={() => {
                                                        setEditingCollection(
                                                            collection,
                                                        );
                                                        setCollectionDialogOpen(
                                                            true,
                                                        );
                                                    }}
                                                >
                                                    <Pencil className="size-3" />
                                                </Button>
                                                <ConfirmDialog
                                                    trigger={
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-6"
                                                            title="Delete collection"
                                                        >
                                                            <Trash2 className="size-3" />
                                                        </Button>
                                                    }
                                                    title={`Delete “${collection.name}”?`}
                                                    description="Assets stay in the library; only the collection grouping is removed."
                                                    onConfirm={() =>
                                                        router.delete(
                                                            `/media/collections/${collection.id}`,
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                />
                                            </span>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </aside>

                    <div className="min-w-0 space-y-4">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search by name, title, or alt text…"
                                    className="pl-9"
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Input
                                    type="date"
                                    value={filters.from}
                                    onChange={(event) =>
                                        apply({ from: event.target.value })
                                    }
                                    aria-label="Uploaded from"
                                    title="Uploaded from"
                                    className="w-36"
                                />
                                <Input
                                    type="date"
                                    value={filters.to}
                                    onChange={(event) =>
                                        apply({ to: event.target.value })
                                    }
                                    aria-label="Uploaded to"
                                    title="Uploaded to"
                                    className="w-36"
                                />
                                <Select
                                    value={filters.type || 'all'}
                                    onValueChange={(value) =>
                                        apply({
                                            type:
                                                value === 'all' ? '' : value,
                                        })
                                    }
                                >
                                    <SelectTrigger className="w-36">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All types
                                        </SelectItem>
                                        <SelectItem value="image">
                                            Images
                                        </SelectItem>
                                        <SelectItem value="video">
                                            Videos
                                        </SelectItem>
                                        <SelectItem value="audio">
                                            Audio
                                        </SelectItem>
                                        <SelectItem value="document">
                                            Documents
                                        </SelectItem>
                                        <SelectItem value="archive">
                                            Archives
                                        </SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select
                                    value={filters.sort || 'newest'}
                                    onValueChange={(value) =>
                                        apply({ sort: value })
                                    }
                                >
                                    <SelectTrigger className="w-36">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="newest">
                                            Newest first
                                        </SelectItem>
                                        <SelectItem value="oldest">
                                            Oldest first
                                        </SelectItem>
                                        <SelectItem value="name">
                                            Name A–Z
                                        </SelectItem>
                                        <SelectItem value="name_desc">
                                            Name Z–A
                                        </SelectItem>
                                        <SelectItem value="size">
                                            Smallest first
                                        </SelectItem>
                                        <SelectItem value="size_desc">
                                            Largest first
                                        </SelectItem>
                                    </SelectContent>
                                </Select>

                                <div className="flex rounded-md border p-0.5">
                                    <Button
                                        variant={
                                            view === 'grid'
                                                ? 'secondary'
                                                : 'ghost'
                                        }
                                        size="icon"
                                        className="size-7"
                                        onClick={() => setView('grid')}
                                        title="Grid view"
                                    >
                                        <Grid3X3 className="size-4" />
                                    </Button>
                                    <Button
                                        variant={
                                            view === 'list'
                                                ? 'secondary'
                                                : 'ghost'
                                        }
                                        size="icon"
                                        className="size-7"
                                        onClick={() => setView('list')}
                                        title="List view"
                                    >
                                        <List className="size-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {selected.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/50 px-3 py-2">
                                <CheckSquare className="size-4 text-muted-foreground" />
                                <span className="text-sm font-medium">
                                    {selected.length} selected
                                </span>
                                <div className="ml-auto flex flex-wrap items-center gap-2">
                                    {can.update && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setMoveOpen(true)}
                                        >
                                            Move to folder
                                        </Button>
                                    )}
                                    {can.delete && (
                                        <ConfirmDialog
                                            trigger={
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                >
                                                    <Trash2 className="size-4" />
                                                    Delete
                                                </Button>
                                            }
                                            title={`Delete ${selected.length} assets?`}
                                            description="Assets that are in use will be skipped and reported. This cannot be undone."
                                            onConfirm={() =>
                                                router.post(
                                                    '/media/bulk',
                                                    {
                                                        action: 'delete',
                                                        ids: selected,
                                                    },
                                                    {
                                                        preserveScroll: true,
                                                        onSuccess: () =>
                                                            setSelected([]),
                                                    },
                                                )
                                            }
                                        />
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setSelected([])}
                                    >
                                        Clear
                                    </Button>
                                </div>
                            </div>
                        )}

                        {media.data.length === 0 ? (
                            <EmptyState
                                icon={Images}
                                title="No media found"
                                description={
                                    filters.search ||
                                    filters.type ||
                                    filters.folder !== 'all'
                                        ? 'No assets match the current filters.'
                                        : 'Upload images and files to start building your library.'
                                }
                                action={
                                    can.upload ? (
                                        <Button
                                            size="sm"
                                            onClick={() => setUploadOpen(true)}
                                        >
                                            <Upload className="size-4" />
                                            Upload media
                                        </Button>
                                    ) : undefined
                                }
                            />
                        ) : view === 'grid' ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                                {media.data.map((item) => {
                                    const isSelected = selected.includes(
                                        item.id,
                                    );

                                    return (
                                        <div
                                            key={item.id}
                                            className={cn(
                                                'group relative overflow-hidden rounded-md border transition-shadow',
                                                isSelected &&
                                                    'border-primary ring-2 ring-primary/25',
                                            )}
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openDetail(item)
                                                }
                                                className="block w-full text-left"
                                            >
                                                <div className="aspect-square overflow-hidden bg-muted">
                                                    <MediaThumb
                                                        media={item}
                                                        className="transition-transform duration-200 group-hover:scale-[1.02]"
                                                    />
                                                </div>
                                                <div className="space-y-0.5 p-2">
                                                    <p className="truncate text-xs font-medium">
                                                        {item.display_name}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        {item.human_size}
                                                        {item.usages_count > 0
                                                            ? ` · ${item.usages_count} use${item.usages_count === 1 ? '' : 's'}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            </button>

                                            <span className="absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded bg-background/80 backdrop-blur">
                                                <Checkbox
                                                    checked={isSelected}
                                                    onCheckedChange={() =>
                                                        toggleSelected(item.id)
                                                    }
                                                    aria-label="Select asset"
                                                />
                                            </span>

                                            {item.usages_count > 0 && (
                                                <Badge
                                                    variant="secondary"
                                                    className="absolute top-1.5 right-1.5 h-5 px-1.5 text-[10px]"
                                                >
                                                    In use
                                                </Badge>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="rounded-lg border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-10">
                                                <Checkbox
                                                    checked={allSelected}
                                                    onCheckedChange={toggleAll}
                                                    aria-label="Select all"
                                                />
                                            </TableHead>
                                            <TableHead>Asset</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Size</TableHead>
                                            <TableHead>Folder</TableHead>
                                            <TableHead>Used</TableHead>
                                            <TableHead>Added</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {media.data.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell>
                                                    <Checkbox
                                                        checked={selected.includes(
                                                            item.id,
                                                        )}
                                                        onCheckedChange={() =>
                                                            toggleSelected(
                                                                item.id,
                                                            )
                                                        }
                                                        aria-label="Select asset"
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openDetail(item)
                                                        }
                                                        className="flex items-center gap-2 text-left"
                                                    >
                                                        <span className="size-9 shrink-0 overflow-hidden rounded border bg-muted">
                                                            <MediaThumb
                                                                media={item}
                                                            />
                                                        </span>
                                                        <span className="max-w-56 truncate font-medium hover:underline">
                                                            {item.display_name}
                                                        </span>
                                                    </button>
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {item.extension.toUpperCase()}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {item.human_size}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {item.folder_id
                                                        ? (folderNames.get(
                                                              item.folder_id,
                                                          ) ?? '—')
                                                        : '—'}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {item.usages_count}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {formatDate(
                                                        item.created_at,
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}

                        <Pagination paginator={media} />
                    </div>
                </div>
            </div>

            <MediaDetailDialog
                media={active}
                open={detailOpen}
                onOpenChange={setDetailOpen}
                folders={folders}
                collections={collections}
                canUpdate={can.update}
                canDelete={can.delete}
            />

            <MediaUploadDialog
                open={uploadOpen}
                onOpenChange={setUploadOpen}
                folderId={
                    filters.folder !== 'all' &&
                    filters.folder !== 'uncategorized'
                        ? Number(filters.folder)
                        : null
                }
                maxMb={limits.max_upload_mb}
                allowedExtensions={limits.allowed_extensions}
                onUploaded={() => refresh()}
            />

            <MediaFolderDialog
                open={folderDialogOpen}
                onOpenChange={setFolderDialogOpen}
                folders={folders}
                folder={editingFolder}
                defaultParentId={
                    filters.folder !== 'all' &&
                    filters.folder !== 'uncategorized'
                        ? Number(filters.folder)
                        : null
                }
            />

            <MediaCollectionDialog
                open={collectionDialogOpen}
                onOpenChange={setCollectionDialogOpen}
                collection={editingCollection}
            />

            <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Move assets</DialogTitle>
                        <DialogDescription>
                            Move {selected.length} selected asset
                            {selected.length === 1 ? '' : 's'} to a folder.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-1.5">
                        <Label>Destination</Label>
                        <Select
                            value={moveFolder || 'none'}
                            onValueChange={(value) =>
                                setMoveFolder(value === 'none' ? '' : value)
                            }
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">
                                    Uncategorized
                                </SelectItem>
                                {folders.map((folder) => (
                                    <SelectItem
                                        key={folder.id}
                                        value={String(folder.id)}
                                    >
                                        {'— '.repeat(folder.depth)}
                                        {folder.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setMoveOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button onClick={bulkMove}>Move</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

MediaIndex.layout = {
    breadcrumbs: [
        {
            title: 'Media',
            href: '/media',
        },
    ],
};
