import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { FolderTree, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import type { CategoryItem, Paginated } from '@/types';

type Props = {
    categories: Paginated<CategoryItem>;
    filters: { search: string };
    can: { manage: boolean };
};

type CategoryForm = {
    name: string;
    slug: string;
    description: string;
};

function CategoryDialog({
    open,
    onOpenChange,
    category,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category: CategoryItem | null;
}) {
    const form = useForm<CategoryForm>({
        name: '',
        slug: '',
        description: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.setData({
            name: category?.name ?? '',
            slug: category?.slug ?? '',
            description: category?.description ?? '',
        });
        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, category]);

    function submit() {
        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (category) {
            form.patch(`/categories/${category.id}`, options);
        } else {
            form.post('/categories', options);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {category ? 'Edit category' : 'New category'}
                    </DialogTitle>
                    <DialogDescription>
                        Categories group posts into broad topics.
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
                        <Label htmlFor="category-name">Name</Label>
                        <Input
                            id="category-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="category-slug">Slug</Label>
                        <Input
                            id="category-slug"
                            value={form.data.slug}
                            onChange={(event) =>
                                form.setData('slug', event.target.value)
                            }
                            placeholder="Generated from the name when empty"
                        />
                        <InputError message={form.errors.slug} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="category-description">
                            Description
                        </Label>
                        <Textarea
                            id="category-description"
                            rows={3}
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData(
                                    'description',
                                    event.target.value,
                                )
                            }
                            maxLength={500}
                        />
                        <InputError message={form.errors.description} />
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
                            {category ? 'Save category' : 'Create category'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function CategoriesIndex({ categories, filters, can }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<CategoryItem | null>(null);

    useEffect(() => {
        setSearch(filters.search ?? '');
    }, [filters.search]);

    useEffect(() => {
        if (search === (filters.search ?? '')) {
            return;
        }

        const timeout = window.setTimeout(() => {
            router.get(
                '/categories',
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
            <Head title="Categories" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Categories"
                    description="Group posts into broad topics used across the blog."
                    actions={
                        can.manage && (
                            <Button
                                onClick={() => {
                                    setEditing(null);
                                    setDialogOpen(true);
                                }}
                            >
                                <Plus className="size-4" />
                                New category
                            </Button>
                        )
                    }
                />

                <div className="relative max-w-sm">
                    <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search categories…"
                        className="pl-9"
                    />
                </div>

                {categories.data.length === 0 ? (
                    <EmptyState
                        icon={FolderTree}
                        title={
                            filters.search
                                ? 'No categories match your search'
                                : 'No categories yet'
                        }
                        description={
                            filters.search
                                ? 'Try a different search term.'
                                : 'Create a category to start organizing your posts.'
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
                                    New category
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Slug</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">
                                        Posts
                                    </TableHead>
                                    {can.manage && (
                                        <TableHead className="w-20" />
                                    )}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {categories.data.map((category) => (
                                    <TableRow key={category.id}>
                                        <TableCell className="font-medium">
                                            {category.name}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            /{category.slug}
                                        </TableCell>
                                        <TableCell className="max-w-md truncate text-muted-foreground">
                                            {category.description || '—'}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums text-muted-foreground">
                                            {category.posts_count}
                                        </TableCell>
                                        {can.manage && (
                                            <TableCell>
                                                <div className="flex justify-end gap-0.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8"
                                                        onClick={() => {
                                                            setEditing(
                                                                category,
                                                            );
                                                            setDialogOpen(
                                                                true,
                                                            );
                                                        }}
                                                        title="Edit category"
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>
                                                    <ConfirmDialog
                                                        trigger={
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8"
                                                                title="Delete category"
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        }
                                                        title={`Delete “${category.name}”?`}
                                                        description="Its posts become uncategorized. This cannot be undone."
                                                        onConfirm={() =>
                                                            router.delete(
                                                                `/categories/${category.id}`,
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

                <Pagination paginator={categories} />
            </div>

            <CategoryDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                category={editing}
            />
        </>
    );
}

CategoriesIndex.layout = {
    breadcrumbs: [{ title: 'Categories', href: '/categories' }],
};
