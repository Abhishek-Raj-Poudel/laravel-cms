import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { EffectiveStatusValue } from '@/types';

const labels: Record<EffectiveStatusValue, string> = {
    draft: 'Draft',
    published: 'Published',
    scheduled: 'Scheduled',
};

const styles: Record<EffectiveStatusValue, string> = {
    draft: 'border-transparent bg-muted text-muted-foreground',
    published:
        'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    scheduled:
        'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
};

export function StatusBadge({
    status,
    className,
}: {
    status: EffectiveStatusValue;
    className?: string;
}) {
    return (
        <Badge variant="outline" className={cn(styles[status], className)}>
            {labels[status]}
        </Badge>
    );
}
