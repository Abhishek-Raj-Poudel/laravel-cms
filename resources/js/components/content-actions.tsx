import { Link, router } from '@inertiajs/react';
import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Props = {
    type: 'pages' | 'posts';
    item: {
        id: number;
        title: string;
        status: 'draft' | 'published';
        preview_url: string;
        can_edit: boolean;
        can_delete: boolean;
    };
    canPublish: boolean;
};

export function ContentActions({ type, item, canPublish }: Props) {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const base = `/${type}`;

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label="Open actions"
                    >
                        <MoreHorizontal className="size-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                    {item.can_edit && (
                        <DropdownMenuItem asChild>
                            <Link href={`${base}/${item.id}/edit`}>
                                Edit
                            </Link>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                        <a
                            href={item.preview_url}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Preview
                        </a>
                    </DropdownMenuItem>
                    {canPublish && (
                        <DropdownMenuItem
                            onSelect={() =>
                                router.patch(
                                    `${base}/${item.id}/status`,
                                    {
                                        status:
                                            item.status === 'published'
                                                ? 'draft'
                                                : 'published',
                                    },
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {item.status === 'published'
                                ? 'Move to draft'
                                : 'Publish'}
                        </DropdownMenuItem>
                    )}
                    {item.can_delete && item.can_edit && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                variant="destructive"
                                onSelect={(event) => {
                                    event.preventDefault();
                                    setConfirmOpen(true);
                                }}
                            >
                                Delete
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title={`Delete “${item.title}”?`}
                description="This content will be removed permanently. This cannot be undone."
                onConfirm={() => router.delete(`${base}/${item.id}`)}
            />
        </>
    );
}
