import { useForm } from '@inertiajs/react';
import { useEffect } from 'react';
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
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { MediaFolderNode } from '@/types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    folders: MediaFolderNode[];
    folder?: MediaFolderNode | null;
    defaultParentId?: number | null;
};

export function MediaFolderDialog({
    open,
    onOpenChange,
    folders,
    folder = null,
    defaultParentId = null,
}: Props) {
    const form = useForm({
        name: '',
        parent_id: '' as string,
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.setData({
            name: folder?.name ?? '',
            parent_id: folder?.parent_id
                ? String(folder.parent_id)
                : defaultParentId
                  ? String(defaultParentId)
                  : '',
        });
        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, folder, defaultParentId]);

    function submit() {
        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        form.transform((data) => ({
            name: data.name,
            parent_id: data.parent_id ? Number(data.parent_id) : null,
        }));

        if (folder) {
            form.patch(`/media/folders/${folder.id}`, options);
        } else {
            form.post('/media/folders', options);
        }
    }

    const parentOptions = folders.filter(
        (candidate) => candidate.id !== folder?.id,
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {folder ? 'Rename folder' : 'New folder'}
                    </DialogTitle>
                    <DialogDescription>
                        Folders organize the library. Assets can be moved
                        between them at any time.
                    </DialogDescription>
                </DialogHeader>

                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit();
                    }}
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="folder-name">Name</Label>
                        <Input
                            id="folder-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Parent folder</Label>
                        <Select
                            value={form.data.parent_id || 'root'}
                            onValueChange={(value) =>
                                form.setData(
                                    'parent_id',
                                    value === 'root' ? '' : value,
                                )
                            }
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="root">
                                    Top level
                                </SelectItem>
                                {parentOptions.map((candidate) => (
                                    <SelectItem
                                        key={candidate.id}
                                        value={String(candidate.id)}
                                    >
                                        {'— '.repeat(candidate.depth)}
                                        {candidate.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.parent_id} />
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {folder ? 'Save folder' : 'Create folder'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
