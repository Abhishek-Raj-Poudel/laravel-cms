import {
    FileArchive,
    FileText,
    Film,
    Image as ImageIcon,
    Music,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';

function iconFor(media: MediaItem) {
    if (media.mime_type.startsWith('video/')) {
        return Film;
    }

    if (media.mime_type.startsWith('audio/')) {
        return Music;
    }

    if (media.mime_type.startsWith('image/')) {
        return ImageIcon;
    }

    if (
        media.mime_type.includes('zip') ||
        media.mime_type.includes('rar') ||
        media.mime_type.includes('gzip')
    ) {
        return FileArchive;
    }

    return FileText;
}

export function MediaThumb({
    media,
    className,
    iconClassName,
}: {
    media: MediaItem;
    className?: string;
    iconClassName?: string;
}) {
    if (media.is_image && media.thumb_url) {
        return (
            <img
                src={media.thumb_url}
                alt={media.alt_text ?? media.display_name}
                loading="lazy"
                className={cn('size-full object-cover', className)}
            />
        );
    }

    const Icon = iconFor(media);

    return (
        <div
            className={cn(
                'flex size-full flex-col items-center justify-center gap-1 bg-muted text-muted-foreground',
                className,
            )}
        >
            <Icon className={cn('size-6', iconClassName)} />
            <span className="text-[10px] font-medium tracking-wide uppercase">
                {media.extension}
            </span>
        </div>
    );
}
