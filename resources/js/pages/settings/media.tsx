import { Head, useForm } from '@inertiajs/react';
import { FormSection } from '@/components/form-section';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type Props = {
    settings: {
        media_max_upload_mb: number | string;
        media_allowed_extensions: string[];
    };
    options: string[];
};

export default function MediaSettings({ settings, options }: Props) {
    const form = useForm({
        media_max_upload_mb: Number(settings.media_max_upload_mb ?? 20),
        media_allowed_extensions: settings.media_allowed_extensions ?? [],
    });

    function toggle(extension: string) {
        form.setData(
            'media_allowed_extensions',
            form.data.media_allowed_extensions.includes(extension)
                ? form.data.media_allowed_extensions.filter(
                      (item) => item !== extension,
                  )
                : [...form.data.media_allowed_extensions, extension],
        );
    }

    function submit() {
        form.patch('/settings/media', { preserveScroll: true });
    }

    return (
        <>
            <Head title="Media settings" />
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="space-y-6"
            >
                <div>
                    <h2 className="text-lg font-semibold">Media settings</h2>
                    <p className="text-sm text-muted-foreground">
                        Upload limits and the file types accepted by the
                        library.
                    </p>
                </div>

                <FormSection
                    title="Uploads"
                    description="Applied to every upload and to the media picker."
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="max-upload">
                            Maximum upload size (MB)
                        </Label>
                        <Input
                            id="max-upload"
                            type="number"
                            min={1}
                            max={1024}
                            value={form.data.media_max_upload_mb}
                            onChange={(event) =>
                                form.setData(
                                    'media_max_upload_mb',
                                    Number(event.target.value),
                                )
                            }
                            className="w-32"
                        />
                        <p className="text-xs text-muted-foreground">
                            Your PHP configuration must allow this size.
                        </p>
                        <InputError
                            message={form.errors.media_max_upload_mb}
                        />
                    </div>
                </FormSection>

                <FormSection
                    title="Allowed file types"
                    description="Only these extensions can be uploaded."
                >
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {options.map((extension) => {
                            const checked =
                                form.data.media_allowed_extensions.includes(
                                    extension,
                                );

                            return (
                                <label
                                    key={extension}
                                    className={cn(
                                        'flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm uppercase',
                                        checked && 'bg-muted/60',
                                    )}
                                >
                                    <Checkbox
                                        checked={checked}
                                        onCheckedChange={() =>
                                            toggle(extension)
                                        }
                                    />
                                    {extension}
                                </label>
                            );
                        })}
                    </div>
                    <InputError
                        message={form.errors.media_allowed_extensions}
                    />
                </FormSection>

                <Button type="submit" disabled={form.processing}>
                    Save media settings
                </Button>
            </form>
        </>
    );
}

MediaSettings.layout = {
    breadcrumbs: [{ title: 'Settings', href: '/settings/media' }],
};
