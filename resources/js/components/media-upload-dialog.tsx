import { useRef, useState } from 'react';
import { CloudUpload, File, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { csrfToken } from '@/lib/http';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    folderId?: number | null;
    maxMb: number;
    allowedExtensions: string[];
    onUploaded: (media: MediaItem[]) => void;
};

function humanSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaUploadDialog({
    open,
    onOpenChange,
    folderId,
    maxMb,
    allowedExtensions,
    onUploaded,
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);

    const accept = allowedExtensions.map((ext) => `.${ext}`).join(',');

    function reset() {
        setFiles([]);
        setDragging(false);
        setUploading(false);
        setProgress(0);
        setError(null);

        if (inputRef.current) {
            inputRef.current.value = '';
        }
    }

    function close(next: boolean) {
        if (uploading) {
            return;
        }

        if (!next) {
            reset();
        }

        onOpenChange(next);
    }

    function addFiles(incoming: FileList | null) {
        if (!incoming) {
            return;
        }

        const accepted = Array.from(incoming).filter((file) => {
            const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

            return allowedExtensions.includes(extension) && file.size <= maxMb * 1024 * 1024;
        });

        if (accepted.length !== incoming.length) {
            setError(
                `Some files were skipped. Only ${allowedExtensions.join(', ')} up to ${maxMb} MB are allowed.`,
            );
        }

        setFiles((current) => {
            const seen = new Set(current.map((file) => `${file.name}:${file.size}`));

            return [
                ...current,
                ...accepted.filter(
                    (file) => !seen.has(`${file.name}:${file.size}`),
                ),
            ];
        });
    }

    function upload() {
        if (files.length === 0 || uploading) {
            return;
        }

        const form = new FormData();
        files.forEach((file) => form.append('files[]', file));

        if (folderId) {
            form.append('folder_id', String(folderId));
        }

        const request = new XMLHttpRequest();
        request.open('POST', '/media');
        request.setRequestHeader('Accept', 'application/json');
        request.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        request.setRequestHeader('X-CSRF-TOKEN', csrfToken());

        request.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                setProgress(Math.round((event.loaded / event.total) * 100));
            }
        };

        request.onload = () => {
            setUploading(false);

            if (request.status >= 200 && request.status < 300) {
                const payload = JSON.parse(request.responseText) as {
                    data: MediaItem[];
                };

                onUploaded(payload.data);
                reset();
                onOpenChange(false);

                return;
            }

            try {
                const payload = JSON.parse(request.responseText) as {
                    message?: string;
                    errors?: Record<string, string[]>;
                };
                const first = Object.values(payload.errors ?? {})[0]?.[0];

                setError(first ?? payload.message ?? 'Upload failed.');
            } catch {
                setError('Upload failed. Please try again.');
            }
        };

        request.onerror = () => {
            setUploading(false);
            setError('The upload could not be completed. Check your connection.');
        };

        setUploading(true);
        setProgress(0);
        setError(null);
        request.send(form);
    }

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Upload media</DialogTitle>
                    <DialogDescription>
                        {allowedExtensions.join(', ')} · up to {maxMb} MB per
                        file.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4">
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        onDragOver={(event) => {
                            event.preventDefault();
                            setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(event) => {
                            event.preventDefault();
                            setDragging(false);
                            addFiles(event.dataTransfer.files);
                        }}
                        className={cn(
                            'flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors',
                            dragging && 'border-primary bg-primary/5',
                        )}
                        disabled={uploading}
                    >
                        <CloudUpload className="size-8 text-muted-foreground" />
                        <span className="text-sm font-medium">
                            Drop files here or click to browse
                        </span>
                        <span className="text-xs text-muted-foreground">
                            Multiple files supported
                        </span>
                    </button>

                    <input
                        ref={inputRef}
                        type="file"
                        multiple
                        accept={accept}
                        className="hidden"
                        onChange={(event) => addFiles(event.target.files)}
                    />

                    {files.length > 0 && (
                        <ul className="grid max-h-48 gap-1 overflow-y-auto">
                            {files.map((file, index) => (
                                <li
                                    key={`${file.name}-${index}`}
                                    className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                                >
                                    <File className="size-4 shrink-0 text-muted-foreground" />
                                    <span className="min-w-0 flex-1 truncate">
                                        {file.name}
                                    </span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        {humanSize(file.size)}
                                    </span>
                                    <button
                                        type="button"
                                        className="text-muted-foreground hover:text-foreground"
                                        onClick={() =>
                                            setFiles((current) =>
                                                current.filter(
                                                    (_, position) =>
                                                        position !== index,
                                                ),
                                            )
                                        }
                                        disabled={uploading}
                                    >
                                        <X className="size-4" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}

                    {uploading && <Progress value={progress} />}

                    {error && (
                        <p className="text-sm text-destructive">{error}</p>
                    )}
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => close(false)}
                        disabled={uploading}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={upload}
                        disabled={uploading || files.length === 0}
                    >
                        {uploading
                            ? `Uploading ${progress}%`
                            : `Upload ${files.length || ''}`.trim()}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
