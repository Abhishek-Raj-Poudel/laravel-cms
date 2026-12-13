import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Paginated, PaginatedLink } from '@/types';

function parseLabel(link: PaginatedLink): string {
    return link.label
        .replace('&laquo;', '')
        .replace('&raquo;', '')
        .replace('Previous', '')
        .replace('Next', '')
        .trim();
}

export function Pagination<T>({ paginator }: { paginator: Paginated<T> }) {
    if (paginator.last_page <= 1) {
        return null;
    }

    const previous = paginator.links[0];
    const next = paginator.links[paginator.links.length - 1];
    const pages = paginator.links.slice(1, -1);

    return (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-muted-foreground">
                Showing {paginator.from ?? 0}–{paginator.to ?? 0} of{' '}
                {paginator.total}
            </p>
            <nav className="flex items-center gap-1" aria-label="Pagination">
                <Button
                    asChild={Boolean(previous?.url)}
                    variant="outline"
                    size="sm"
                    disabled={!previous?.url}
                >
                    {previous?.url ? (
                        <Link href={previous.url} preserveScroll preserveState>
                            <ChevronLeft className="size-4" />
                            <span className="sr-only sm:not-sr-only">Prev</span>
                        </Link>
                    ) : (
                        <span>
                            <ChevronLeft className="size-4" />
                            <span className="sr-only sm:not-sr-only">Prev</span>
                        </span>
                    )}
                </Button>

                {pages.map((link, index) =>
                    link.url ? (
                        <Button
                            key={index}
                            asChild
                            variant={link.active ? 'default' : 'outline'}
                            size="sm"
                            className="min-w-9"
                        >
                            <Link href={link.url} preserveScroll preserveState>
                                {parseLabel(link)}
                            </Link>
                        </Button>
                    ) : (
                        <span
                            key={index}
                            className="px-2 text-sm text-muted-foreground"
                        >
                            {parseLabel(link)}
                        </span>
                    ),
                )}

                <Button
                    asChild={Boolean(next?.url)}
                    variant="outline"
                    size="sm"
                    disabled={!next?.url}
                >
                    {next?.url ? (
                        <Link href={next.url} preserveScroll preserveState>
                            <span className="sr-only sm:not-sr-only">Next</span>
                            <ChevronRight className="size-4" />
                        </Link>
                    ) : (
                        <span>
                            <span className="sr-only sm:not-sr-only">Next</span>
                            <ChevronRight className="size-4" />
                        </span>
                    )}
                </Button>
            </nav>
        </div>
    );
}
