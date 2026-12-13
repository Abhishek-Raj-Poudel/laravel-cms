import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function FormSection({
    title,
    description,
    children,
    className,
    action,
}: {
    title: string;
    description?: string;
    children: ReactNode;
    className?: string;
    action?: ReactNode;
}) {
    return (
        <section
            className={cn(
                'grid gap-4 border-b pb-6 last:border-b-0 last:pb-0',
                className,
            )}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                    <h2 className="text-sm font-semibold">{title}</h2>
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {action}
            </div>
            <div className="grid gap-4">{children}</div>
        </section>
    );
}
