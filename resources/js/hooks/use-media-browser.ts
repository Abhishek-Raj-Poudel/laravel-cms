import { useCallback, useEffect, useRef, useState } from 'react';
import { firstError, jsonFetch } from '@/lib/http';
import type {
    MediaFolderNode,
    MediaItem,
    MediaLimits,
    Paginated,
    PaginatedLink,
} from '@/types';

export type MediaBrowserFilters = {
    search: string;
    type: string;
    folder: string;
    sort: string;
};

type JsonPagination = {
    data: MediaItem[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        from: number | null;
        to: number | null;
        links: PaginatedLink[];
    };
    folders: MediaFolderNode[];
    limits: MediaLimits;
};

const emptyFilters = (type = ''): MediaBrowserFilters => ({
    search: '',
    type,
    folder: 'all',
    sort: 'newest',
});

export function useMediaBrowser({
    enabled,
    initialType = '',
}: {
    enabled: boolean;
    initialType?: string;
}) {
    const [filters, setFiltersState] = useState<MediaBrowserFilters>(() =>
        emptyFilters(initialType),
    );
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [media, setMedia] = useState<MediaItem[]>([]);
    const [meta, setMeta] = useState<JsonPagination['meta'] | null>(null);
    const [folders, setFolders] = useState<MediaFolderNode[]>([]);
    const [limits, setLimits] = useState<MediaLimits | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const requestRef = useRef(0);

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setDebouncedSearch(filters.search);
            setPage(1);
        }, 300);

        return () => window.clearTimeout(timeout);
    }, [filters.search]);

    const setFilter = useCallback(
        <K extends keyof MediaBrowserFilters>(
            key: K,
            value: MediaBrowserFilters[K],
        ) => {
            setFiltersState((current) => ({ ...current, [key]: value }));
            setPage(1);
        },
        [],
    );

    const reload = useCallback(() => {
        setRefreshKey((key) => key + 1);
    }, []);

    useEffect(() => {
        if (!enabled) {
            return;
        }

        const controller = new AbortController();
        const requestId = ++requestRef.current;

        setLoading(true);
        setError(null);

        const params = new URLSearchParams();
        params.set('page', String(page));

        if (debouncedSearch.trim() !== '') {
            params.set('search', debouncedSearch.trim());
        }

        if (filters.type !== '') {
            params.set('type', filters.type);
        }

        if (filters.folder !== 'all') {
            params.set('folder', filters.folder);
        }

        params.set('sort', filters.sort);

        jsonFetch<JsonPagination>(`/media/browse?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((payload) => {
                if (requestRef.current !== requestId) {
                    return;
                }

                setMedia(payload.data);
                setMeta(payload.meta);
                setFolders(payload.folders);
                setLimits(payload.limits);
            })
            .catch((exception) => {
                if (controller.signal.aborted) {
                    return;
                }

                setError(firstError(exception));
            })
            .finally(() => {
                if (requestRef.current === requestId) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [
        enabled,
        page,
        debouncedSearch,
        filters.type,
        filters.folder,
        filters.sort,
        refreshKey,
    ]);

    const paginated: Paginated<MediaItem> | null = meta
        ? {
              data: media,
              current_page: meta.current_page,
              last_page: meta.last_page,
              per_page: meta.per_page,
              total: meta.total,
              from: meta.from,
              to: meta.to,
              links: meta.links,
          }
        : null;

    return {
        media,
        meta: paginated,
        folders,
        limits,
        filters,
        setFilter,
        page,
        setPage,
        loading,
        error,
        reload,
    };
}
