import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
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
import type { Paginated, TagItem } from '@/types';

type Props = {
    tags: Paginated<TagItem>;
    filters: { search: string };
    can: { manage: boolean };
};

function TagDialog({
    open,
    onOpenChange,
    tag,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tag: TagItem | null;
}) {
    const form = useForm({ name: '', slug: '' });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.setData({
            name: tag?.name ?? '',
            slug: tag?.slug ?? '',
        });
        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, tag]);

    function submit() {
        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (tag) {
            form.patch(`/tags/${tag.id}`, options);
        } else {
            form.post('/tags', options);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>
                        {tag ? 'Edit tag' : 'New tag'}
                    </DialogTitle>
                    <DialogDescription>
                        Tags add flexible labels to posts.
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
                        <Label htmlFor="tag-name">Name</Label>
                        <Input
                            id="tag-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="tag-slug">Slug</Label>
                        <Input
                            id="tag-slug"
                            value={form.data.slug}
                            onChange={(event) =>
                                form.setData('slug', event.target.value)
                            }
                            placeholder="Generated from the name when empty"
                        />
                        <InputError message={form.errors.slug} />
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
                            {tag ? 'Save tag' : 'Create tag'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function TagsIndex({ tags, filters, can }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<TagItem | null>(null);

    useEffect(() => {
        setSearch(filters.search ?? '');
    }, [filters.search]);

    useEffect(() => {
        if (search === (filters.search ?? '')) {
            return;
        }

        const timeout = window.setTimeout(() => {
            router.get(
                '/tags',
                search ? { search } : {},
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        }, 350);

        return () => window.clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    return (
        <>
            <Head title="Tags" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Tags"
                    description="Flexible labels that describe what a post is about."
                    actions={
                        can.manage && (
                            <Button
                                onClick={() => {
                                    setEditing(null);
                                    setDialogOpen(true);
                                }}
                            >
                                <Plus className="size-4" />
                                New tag
                            </Button>
                        )
                    }
                />

                <div className="relative max-w-sm">
                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search tags…"
                        className="pl-9"
                    />
                </div>

                {tags.data.length === 0 ? (
                    <EmptyState
                        icon={Tag}
                        title={
                            filters.search
                                ? 'No tags match your search'
                                : 'No tags yet'
                        }
                        description={
                            filters.search
                                ? 'Try a different search term.'
                                : 'Create tags to label and filter your posts.'
                        }
                        action={
                            can.manage ? (
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        setEditing(null);
                                        setDialogOpen(true);
                                    }}
                                >
                                    <Plus className="size-4" />
                                    New tag
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {tags.data.map((tag) => (
                            <div
                                key={tag.id}
                                className="flex items-center gap-2 rounded-md border px-3 py-2"
                            >
                                <Badge
                                    variant="secondary"
                                    className="font-normal"
                                >
                                    {tag.name}
                                </Badge>
                                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                                    /{tag.slug}
                                </span>
                                <span className="text-xs tabular-nums text-muted-foreground">
                                    {tag.posts_count}
                                </span>
                                {can.manage && (
                                    <div className="flex shrink-0">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-7"
                                            onClick={() => {
                                                setEditing(tag);
                                                setDialogOpen(true);
                                            }}
                                            title="Edit tag"
                                        >
                                            <Pencil className="size-3.5" />
                                        </Button>
                                        <ConfirmDialog
                                            trigger={
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-7"
                                                    title="Delete tag"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            }
                                            title={`Delete “${tag.name}”?`}
                                            description="It is removed from all posts. This cannot be undone."
                                            onConfirm={() =>
                                                router.delete(
                                                    `/tags/${tag.id}`,
                                                    {
                                                        preserveScroll: true,
                                                    },
                                                )
                                            }
                                        />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                <Pagination paginator={tags} />
            </div>

            <TagDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                tag={editing}
            />
        </>
    );
}

TagsIndex.layout = {
    breadcrumbs: [{ title: 'Tags', href: '/tags' }],
};
