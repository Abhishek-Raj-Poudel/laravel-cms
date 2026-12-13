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
import type { MediaCollectionRef } from '@/types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    collection?: MediaCollectionRef | null;
};

export function MediaCollectionDialog({
    open,
    onOpenChange,
    collection = null,
}: Props) {
    const form = useForm({
        name: '',
        description: '',
    });

    useEffect(() => {
        if (!open) {
            return;
        }

        form.setData({
            name: collection?.name ?? '',
            description: collection?.description ?? '',
        });
        form.clearErrors();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, collection]);

    function submit() {
        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (collection) {
            form.patch(`/media/collections/${collection.id}`, options);
        } else {
            form.post('/media/collections', options);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {collection ? 'Edit collection' : 'New collection'}
                    </DialogTitle>
                    <DialogDescription>
                        Collections group assets across folders, such as a
                        campaign or a product launch.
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
                        <Label htmlFor="collection-name">Name</Label>
                        <Input
                            id="collection-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="collection-description">
                            Description
                        </Label>
                        <Input
                            id="collection-description"
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            placeholder="Optional"
                        />
                        <InputError message={form.errors.description} />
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
                            {collection ? 'Save collection' : 'Create collection'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
