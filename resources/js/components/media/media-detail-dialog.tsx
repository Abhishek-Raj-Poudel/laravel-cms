import { router, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MediaThumb } from '@/components/media-thumb';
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
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime } from '@/lib/format';
import type {
    MediaCollectionRef,
    MediaFolderNode,
    MediaItem,
} from '@/types';

type Props = {
    media: MediaItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    folders: MediaFolderNode[];
    collections: MediaCollectionRef[];
    canUpdate: boolean;
    canDelete: boolean;
};

export function MediaDetailDialog({
    media,
    open,
    onOpenChange,
    folders,
    collections,
    canUpdate,
    canDelete,
}: Props) {
    const [copied, setCopied] = useState(false);
    const form = useForm({
        display_name: '',
        title: '',
        alt_text: '',
        description: '',
        folder_id: '' as string,
        tags: '',
        collections: [] as number[],
    });

    const initial = useMemo(
        () => ({
            display_name: media?.display_name ?? '',
            title: media?.title ?? '',
            alt_text: media?.alt_text ?? '',
            description: media?.description ?? '',
            folder_id: media?.folder_id ? String(media.folder_id) : '',
            tags: (media?.tags ?? []).map((tag) => tag.name).join(', '),
            collections: (media?.collections ?? []).map(
                (collection) => collection.id,
            ),
        }),
        [media],
    );

    useEffect(() => {
        if (!open) {
            return;
        }

        form.setData(initial);
        form.clearErrors();
        setCopied(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, initial]);

    if (!media) {
        return null;
    }

    function copyUrl() {
        if (!media) {
            return;
        }

        const absoluteUrl = media.url.startsWith('http')
            ? media.url
            : `${window.location.origin}${media.url}`;

        navigator.clipboard?.writeText(absoluteUrl).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        });
    }

    function submit() {
        form.transform((data) => ({
            display_name: data.display_name,
            title: data.title || null,
            alt_text: data.alt_text || null,
            description: data.description || null,
            folder_id: data.folder_id ? Number(data.folder_id) : null,
            tags: data.tags
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
            collections: data.collections,
        }));

        form.patch(`/media/${media?.id}`, {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    }

    function toggleCollection(id: number) {
        form.setData(
            'collections',
            form.data.collections.includes(id)
                ? form.data.collections.filter(
                      (collection) => collection !== id,
                  )
                : [...form.data.collections, id],
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="truncate pr-6">
                        {media.display_name}
                    </DialogTitle>
                    <DialogDescription>
                        {media.mime_type} · {media.human_size}
                        {media.width && media.height
                            ? ` · ${media.width}×${media.height}`
                            : ''}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-5 md:grid-cols-[16rem_1fr]">
                    <div className="space-y-3">
                        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-md border bg-muted">
                            {media.is_image ? (
                                <img
                                    src={media.preview_url ?? media.url}
                                    alt={media.alt_text ?? media.display_name}
                                    className="size-full object-contain"
                                />
                            ) : (
                                <MediaThumb
                                    media={media}
                                    iconClassName="size-12"
                                />
                            )}
                        </div>

                        <div className="space-y-1.5 text-xs text-muted-foreground">
                            <p>
                                Uploaded{' '}
                                {formatDateTime(media.created_at)}
                            </p>
                            <p className="truncate" title={media.original_name}>
                                {media.original_name}
                            </p>
                            <p className="truncate font-mono text-[11px]" title={media.path}>
                                {media.path}
                            </p>
                            <p>
                                {media.usages_count} usage
                                {media.usages_count === 1 ? '' : 's'}
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={copyUrl}
                            >
                                {copied ? (
                                    <Check className="size-4" />
                                ) : (
                                    <Copy className="size-4" />
                                )}
                                {copied ? 'Copied' : 'Copy URL'}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                asChild
                            >
                                <a
                                    href={media.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <Download className="size-4" />
                                    Open file
                                </a>
                            </Button>
                            {canDelete &&
                                (media.usages_count > 0 ? (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled
                                        title="In use — remove references first"
                                    >
                                        <Trash2 className="size-4" />
                                        Delete
                                    </Button>
                                ) : (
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
                                        title="Delete this asset?"
                                        description="The file and its generated sizes are removed permanently. This cannot be undone."
                                        onConfirm={() =>
                                            router.delete(
                                                `/media/${media.id}`,
                                                {
                                                    preserveScroll: true,
                                                    onSuccess: () =>
                                                        onOpenChange(false),
                                                },
                                            )
                                        }
                                    />
                                ))}
                        </div>

                        {media.usages_count > 0 && (
                            <p className="flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                In use. Remove it from content before deleting.
                            </p>
                        )}
                    </div>

                    <form
                        className="grid content-start gap-3"
                        onSubmit={(event) => {
                            event.preventDefault();
                            submit();
                        }}
                    >
                        <div className="grid gap-1.5">
                            <Label htmlFor="media-name">Display name</Label>
                            <Input
                                id="media-name"
                                value={form.data.display_name}
                                onChange={(event) =>
                                    form.setData(
                                        'display_name',
                                        event.target.value,
                                    )
                                }
                                disabled={!canUpdate}
                            />
                            <InputError
                                message={form.errors.display_name}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="media-title">Title</Label>
                            <Input
                                id="media-title"
                                value={form.data.title}
                                onChange={(event) =>
                                    form.setData('title', event.target.value)
                                }
                                disabled={!canUpdate}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="media-alt">Alt text</Label>
                            <Input
                                id="media-alt"
                                value={form.data.alt_text}
                                onChange={(event) =>
                                    form.setData(
                                        'alt_text',
                                        event.target.value,
                                    )
                                }
                                placeholder="Describe the image for accessibility"
                                disabled={!canUpdate}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="media-description">
                                Description
                            </Label>
                            <Textarea
                                id="media-description"
                                rows={2}
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                                disabled={!canUpdate}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label>Folder</Label>
                            <Select
                                value={form.data.folder_id || 'none'}
                                onValueChange={(value) =>
                                    form.setData(
                                        'folder_id',
                                        value === 'none' ? '' : value,
                                    )
                                }
                                disabled={!canUpdate}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Uncategorized" />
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

                        <div className="grid gap-1.5">
                            <Label htmlFor="media-tags">Tags</Label>
                            <Input
                                id="media-tags"
                                value={form.data.tags}
                                onChange={(event) =>
                                    form.setData('tags', event.target.value)
                                }
                                placeholder="hero, team, product"
                                disabled={!canUpdate}
                            />
                            <p className="text-xs text-muted-foreground">
                                Separate tags with commas. New tags are created
                                automatically.
                            </p>
                        </div>

                        {collections.length > 0 && (
                            <div className="grid gap-1.5">
                                <Label>Collections</Label>
                                <div className="grid max-h-32 gap-1.5 overflow-y-auto rounded-md border p-2">
                                    {collections.map((collection) => (
                                        <label
                                            key={collection.id}
                                            className="flex items-center gap-2 text-sm"
                                        >
                                            <input
                                                type="checkbox"
                                                className="accent-primary"
                                                checked={form.data.collections.includes(
                                                    collection.id,
                                                )}
                                                onChange={() =>
                                                    toggleCollection(
                                                        collection.id,
                                                    )
                                                }
                                                disabled={!canUpdate}
                                            />
                                            {collection.name}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {canUpdate && (
                            <DialogFooter className="mt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onOpenChange(false)}
                                    disabled={form.processing}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    Save details
                                </Button>
                            </DialogFooter>
                        )}
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
