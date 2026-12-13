import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { MediaPicker } from '@/components/media-picker';
import { MediaThumb } from '@/components/media-thumb';
import { Button } from '@/components/ui/button';
import type { MediaItem } from '@/types';

export function MediaField({
    value,
    onChange,
    label = 'Choose image',
    hint,
}: {
    value: MediaItem | null;
    onChange: (media: MediaItem | null) => void;
    label?: string;
    hint?: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <div className="flex items-start gap-4">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
                {value ? (
                    <MediaThumb media={value} />
                ) : (
                    <ImagePlus className="size-6 text-muted-foreground" />
                )}
            </div>
            <div className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setOpen(true)}
                    >
                        {value ? 'Replace' : label}
                    </Button>
                    {value && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onChange(null)}
                        >
                            <X className="size-4" />
                            Remove
                        </Button>
                    )}
                </div>
                {value ? (
                    <p className="max-w-xs truncate text-xs text-muted-foreground">
                        {value.display_name}
                    </p>
                ) : (
                    hint && (
                        <p className="max-w-xs text-xs text-muted-foreground">
                            {hint}
                        </p>
                    )
                )}
            </div>

            <MediaPicker
                open={open}
                onOpenChange={setOpen}
                imagesOnly
                selected={value ? [value] : []}
                onSelect={(selection) => onChange(selection[0] ?? null)}
                title="Featured image"
                description="Choose an image from the media library."
            />
        </div>
    );
}
