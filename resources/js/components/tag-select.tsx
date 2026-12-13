import { useState } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import type { Option } from '@/types';

export function TagSelect({
    options,
    value,
    onChange,
}: {
    options: Option[];
    value: number[];
    onChange: (ids: number[]) => void;
}) {
    const [query, setQuery] = useState('');

    const filtered = options.filter((option) =>
        option.name.toLowerCase().includes(query.trim().toLowerCase()),
    );

    const selected = options.filter((option) => value.includes(option.id));

    function toggle(id: number) {
        onChange(
            value.includes(id)
                ? value.filter((current) => current !== id)
                : [...value, id],
        );
    }

    return (
        <div className="rounded-md border">
            {selected.length > 0 && (
                <div className="flex flex-wrap gap-1 border-b p-2">
                    {selected.map((tag) => (
                        <Badge
                            key={tag.id}
                            variant="secondary"
                            className="gap-1 font-normal"
                        >
                            {tag.name}
                            <button
                                type="button"
                                onClick={() => toggle(tag.id)}
                                aria-label={`Remove ${tag.name}`}
                            >
                                <X className="size-3" />
                            </button>
                        </Badge>
                    ))}
                </div>
            )}

            <div className="p-2">
                <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Filter tags…"
                    className="h-8"
                />
            </div>

            <div className="grid max-h-36 gap-1 overflow-y-auto px-2 pb-2">
                {filtered.length === 0 ? (
                    <p className="px-1 py-2 text-xs text-muted-foreground">
                        No tags found. Create tags in Taxonomy.
                    </p>
                ) : (
                    filtered.map((tag) => (
                        <label
                            key={tag.id}
                            className="flex items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted"
                        >
                            <Checkbox
                                checked={value.includes(tag.id)}
                                onCheckedChange={() => toggle(tag.id)}
                            />
                            {tag.name}
                        </label>
                    ))
                )}
            </div>
        </div>
    );
}
