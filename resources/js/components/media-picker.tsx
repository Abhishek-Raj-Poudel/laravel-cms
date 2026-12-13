import { useEffect, useState } from 'react';
import { Check, ImageOff, Search, Upload } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MediaThumb } from '@/components/media-thumb';
import { MediaUploadDialog } from '@/components/media-upload-dialog';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useMediaBrowser } from '@/hooks/use-media-browser';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (media: MediaItem[]) => void;
    multiple?: boolean;
    imagesOnly?: boolean;
    selected?: MediaItem[];
    title?: string;
    description?: string;
};

const defaultExtensions = [
    'jpg',
    'jpeg',
    'png',
    'gif',
    'webp',
    'avif',
    'mp4',
    'webm',
    'mp3',
    'wav',
    'pdf',
    'doc',
    'docx',
    'xls',
    'xlsx',
    'ppt',
    'pptx',
    'txt',
    'csv',
    'zip',
];

export function MediaPicker({
    open,
    onOpenChange,
    onSelect,
    multiple = false,
    imagesOnly = false,
    selected = [],
    title = 'Media library',
    description = 'Select an asset from the library or upload a new one.',
}: Props) {
    const browser = useMediaBrowser({
        enabled: open,
        initialType: imagesOnly ? 'image' : '',
    });
    const [uploadOpen, setUploadOpen] = useState(false);
    const [selection, setSelection] = useState<MediaItem[]>([]);

    useEffect(() => {
        if (open) {
            setSelection(selected);
        }
    }, [open, selected]);

    function toggle(media: MediaItem) {
        if (!multiple) {
            setSelection([media]);

            return;
        }

        setSelection((current) =>
            current.some((item) => item.id === media.id)
                ? current.filter((item) => item.id !== media.id)
                : [...current, media],
        );
    }

    function confirm() {
        if (selection.length === 0) {
            return;
        }

        onSelect(selection);
        onOpenChange(false);
    }

    const meta = browser.meta;

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={browser.filters.search}
                                onChange={(event) =>
                                    browser.setFilter(
                                        'search',
                                        event.target.value,
                                    )
                                }
                                placeholder="Search media…"
                                className="pl-9"
                            />
                        </div>

                        {!imagesOnly && (
                            <Select
                                value={browser.filters.type || 'all'}
                                onValueChange={(value) =>
                                    browser.setFilter(
                                        'type',
                                        value === 'all' ? '' : value,
                                    )
                                }
                            >
                                <SelectTrigger className="w-full sm:w-36">
                                    <SelectValue placeholder="All types" />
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
                        )}

                        <Select
                            value={browser.filters.folder}
                            onValueChange={(value) =>
                                browser.setFilter('folder', value)
                            }
                        >
                            <SelectTrigger className="w-full sm:w-44">
                                <SelectValue placeholder="All folders" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All folders</SelectItem>
                                <SelectItem value="uncategorized">
                                    Uncategorized
                                </SelectItem>
                                {browser.folders.map((folder) => (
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

                        {browser.limits && (
                            <Button
                                variant="outline"
                                onClick={() => setUploadOpen(true)}
                            >
                                <Upload className="size-4" />
                                Upload
                            </Button>
                        )}
                    </div>

                    <div className="min-h-[22rem]">
                        {browser.loading && browser.media.length === 0 ? (
                            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                                {Array.from({ length: 12 }).map((_, index) => (
                                    <Skeleton
                                        key={index}
                                        className="aspect-square rounded-md"
                                    />
                                ))}
                            </div>
                        ) : browser.media.length === 0 ? (
                            <EmptyState
                                icon={ImageOff}
                                title="No media found"
                                description={
                                    browser.filters.search
                                        ? 'Try a different search term or filter.'
                                        : 'Upload an asset to get started.'
                                }
                            />
                        ) : (
                            <div className="grid max-h-[50vh] grid-cols-3 gap-3 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-6">
                                {browser.media.map((media) => {
                                    const isSelected = selection.some(
                                        (item) => item.id === media.id,
                                    );

                                    return (
                                        <button
                                            key={media.id}
                                            type="button"
                                            onClick={() => toggle(media)}
                                            className={cn(
                                                'group relative overflow-hidden rounded-md border text-left transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                                isSelected
                                                    ? 'border-primary ring-2 ring-primary/30'
                                                    : 'hover:border-foreground/30',
                                            )}
                                        >
                                            <div className="aspect-square overflow-hidden bg-muted">
                                                <MediaThumb media={media} />
                                            </div>
                                            <div className="flex items-center gap-1 px-2 py-1.5">
                                                <span className="min-w-0 flex-1 truncate text-xs">
                                                    {media.display_name}
                                                </span>
                                            </div>
                                            {isSelected && (
                                                <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                                    <Check className="size-3" />
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {browser.error && (
                            <p className="mt-3 text-sm text-destructive">
                                {browser.error}
                            </p>
                        )}
                    </div>

                    {meta && meta.last_page > 1 && (
                        <div className="flex items-center justify-between border-t pt-3">
                            <span className="text-xs text-muted-foreground">
                                Page {meta.current_page} of {meta.last_page} ·{' '}
                                {meta.total} assets
                            </span>
                            <div className="flex gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={meta.current_page <= 1}
                                    onClick={() =>
                                        browser.setPage(meta.current_page - 1)
                                    }
                                >
                                    Prev
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        meta.current_page >= meta.last_page
                                    }
                                    onClick={() =>
                                        browser.setPage(meta.current_page + 1)
                                    }
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="items-center sm:justify-between">
                        <span className="text-sm text-muted-foreground">
                            {selection.length === 0
                                ? multiple
                                    ? 'No assets selected'
                                    : 'Select an asset'
                                : `${selection.length} selected`}
                        </span>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={confirm}
                                disabled={
                                    selection.length === 0 ||
                                    (!multiple && browser.loading)
                                }
                            >
                                {browser.loading && (
                                    <Spinner className="size-4" />
                                )}
                                Use selection
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {browser.limits && (
                <MediaUploadDialog
                    open={uploadOpen}
                    onOpenChange={setUploadOpen}
                    folderId={
                        browser.filters.folder !== 'all' &&
                        browser.filters.folder !== 'uncategorized'
                            ? Number(browser.filters.folder)
                            : null
                    }
                    maxMb={browser.limits.max_upload_mb}
                    allowedExtensions={
                        browser.limits.allowed_extensions.length > 0
                            ? browser.limits.allowed_extensions
                            : defaultExtensions
                    }
                    onUploaded={(media) => {
                        browser.reload();
                        setSelection((current) =>
                            multiple ? [...current, ...media] : media,
                        );
                    }}
                />
            )}
        </>
    );
}
