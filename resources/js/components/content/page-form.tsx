import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    ExternalLink,
    Save,
    Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormSection } from '@/components/form-section';
import { MediaField } from '@/components/media-field';
import { PageHeader } from '@/components/page-header';
import { RichTextEditor } from '@/components/rich-text-editor';
import { Button } from '@/components/ui/button';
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
import { Textarea } from '@/components/ui/textarea';
import { slugify, toDateTimeInput } from '@/lib/format';
import type {
    ContentStatusValue,
    MediaItem,
    PageItem,
} from '@/types';

type Props = {
    page?: PageItem;
    defaults?: {
        template: string;
        seo_title: string | null;
        seo_description: string | null;
    };
    can: {
        publish: boolean;
        delete?: boolean;
    };
};

const templates = [
    { value: 'default', label: 'Default' },
    { value: 'landing', label: 'Landing' },
    { value: 'full-width', label: 'Full width' },
];

export function PageForm({ page, defaults, can }: Props) {
    const [slugTouched, setSlugTouched] = useState(Boolean(page?.slug));

    const form = useForm({
        title: page?.title ?? '',
        slug: page?.slug ?? '',
        template: page?.template ?? defaults?.template ?? 'default',
        content: page?.content ?? '',
        status: page?.status ?? 'draft',
        published_at: toDateTimeInput(page?.published_at),
        featured_media: (page?.featured_media ?? null) as MediaItem | null,
        seo_title: page?.seo_title ?? defaults?.seo_title ?? '',
        seo_description:
            page?.seo_description ?? defaults?.seo_description ?? '',
    });

    const isPublished = page?.status === 'published';

    useEffect(() => {
        if (slugTouched || !form.data.title) {
            return;
        }

        form.setData('slug', slugify(form.data.title));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [form.data.title, slugTouched]);

    function submit() {
        form.transform((data) => ({
            title: data.title,
            slug: data.slug || null,
            template: data.template,
            content: data.content,
            status: data.status,
            published_at: data.published_at || null,
            featured_media_id: data.featured_media?.id ?? null,
            seo_title: data.seo_title || null,
            seo_description: data.seo_description || null,
        }));

        const options = { preserveScroll: true };

        if (page) {
            form.patch(`/pages/${page.id}`, options);
        } else {
            form.post('/pages', options);
        }
    }

    return (
        <>
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={page ? 'Edit page' : 'Create page'}
                    description={
                        page
                            ? 'Update the content, publishing state, and SEO details for this page.'
                            : 'Add a new page to the site, then publish it when it is ready.'
                    }
                    actions={
                        <>
                            {page && (
                                <Button variant="outline" asChild>
                                    <a
                                        href={page.preview_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <ExternalLink className="size-4" />
                                        Preview
                                    </a>
                                </Button>
                            )}
                            {page && can.delete && (
                                <ConfirmDialog
                                    trigger={
                                        <Button variant="outline">
                                            <Trash2 className="size-4" />
                                            Delete
                                        </Button>
                                    }
                                    title={`Delete “${page.title}”?`}
                                    description="This page will be removed permanently."
                                    onConfirm={() =>
                                        router.delete(`/pages/${page.id}`)
                                    }
                                />
                            )}
                            <Button
                                type="submit"
                                form="page-form"
                                disabled={form.processing}
                            >
                                <Save className="size-4" />
                                {page ? 'Save changes' : 'Create page'}
                            </Button>
                        </>
                    }
                />

                <form
                    id="page-form"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit();
                    }}
                    className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
                >
                    <div className="min-w-0 space-y-6">
                        <div className="space-y-4 rounded-lg border bg-card p-5">
                            <div className="grid gap-1.5">
                                <Label htmlFor="page-title">Title</Label>
                                <Input
                                    id="page-title"
                                    value={form.data.title}
                                    onChange={(event) =>
                                        form.setData(
                                            'title',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="About us"
                                    className="text-base"
                                    autoFocus
                                />
                                <InputError message={form.errors.title} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="page-slug">Slug</Label>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-sm text-muted-foreground">
                                        /
                                    </span>
                                    <Input
                                        id="page-slug"
                                        value={form.data.slug}
                                        onChange={(event) => {
                                            setSlugTouched(true);
                                            form.setData(
                                                'slug',
                                                event.target.value,
                                            );
                                        }}
                                        placeholder="about-us"
                                    />
                                </div>
                                <InputError message={form.errors.slug} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Content</Label>
                            <RichTextEditor
                                value={form.data.content}
                                onChange={(html) =>
                                    form.setData('content', html)
                                }
                                placeholder="Start writing your page…"
                            />
                            <InputError message={form.errors.content} />
                        </div>
                    </div>

                    <aside className="space-y-4">
                        <div className="space-y-4 rounded-lg border bg-card p-5">
                            <FormSection
                                title="Publishing"
                                description="Control visibility and scheduling."
                            >
                                <div className="grid gap-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(value) =>
                                            form.setData(
                                                'status',
                                                value as ContentStatusValue,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="draft">
                                                Draft
                                            </SelectItem>
                                            <SelectItem
                                                value="published"
                                                disabled={
                                                    !can.publish &&
                                                    !isPublished
                                                }
                                            >
                                                Published
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.status}
                                    />
                                    {!can.publish && (
                                        <p className="text-xs text-muted-foreground">
                                            You can save drafts. An editor or
                                            administrator publishes pages.
                                        </p>
                                    )}
                                </div>

                                {form.data.status === 'published' && (
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="page-published-at">
                                            Publish date
                                        </Label>
                                        <Input
                                            id="page-published-at"
                                            type="datetime-local"
                                            value={form.data.published_at}
                                            onChange={(event) =>
                                                form.setData(
                                                    'published_at',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Leave empty to publish immediately.
                                        </p>
                                        <InputError
                                            message={
                                                form.errors.published_at
                                            }
                                        />
                                    </div>
                                )}

                                <div className="grid gap-1.5">
                                    <Label>Template</Label>
                                    <Select
                                        value={form.data.template}
                                        onValueChange={(value) =>
                                            form.setData('template', value)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {templates.map((template) => (
                                                <SelectItem
                                                    key={template.value}
                                                    value={template.value}
                                                >
                                                    {template.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.template}
                                    />
                                </div>
                            </FormSection>
                        </div>

                        <div className="space-y-4 rounded-lg border bg-card p-5">
                            <FormSection
                                title="Featured image"
                                description="Used for previews and social sharing."
                            >
                                <MediaField
                                    value={form.data.featured_media}
                                    onChange={(media) =>
                                        form.setData('featured_media', media)
                                    }
                                />
                            </FormSection>
                        </div>

                        <div className="space-y-4 rounded-lg border bg-card p-5">
                            <FormSection
                                title="Search engine optimization"
                                description="Optional overrides for search and social."
                            >
                                <div className="grid gap-1.5">
                                    <Label htmlFor="page-seo-title">
                                        SEO title
                                    </Label>
                                    <Input
                                        id="page-seo-title"
                                        value={form.data.seo_title}
                                        onChange={(event) =>
                                            form.setData(
                                                'seo_title',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={255}
                                    />
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                        <span>
                                            Defaults to the page title.
                                        </span>
                                        <span>
                                            {form.data.seo_title.length}/255
                                        </span>
                                    </div>
                                    <InputError
                                        message={form.errors.seo_title}
                                    />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="page-seo-description">
                                        Meta description
                                    </Label>
                                    <Textarea
                                        id="page-seo-description"
                                        rows={3}
                                        value={form.data.seo_description}
                                        onChange={(event) =>
                                            form.setData(
                                                'seo_description',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={500}
                                    />
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                        <span>
                                            Aim for 120–160 characters.
                                        </span>
                                        <span>
                                            {form.data.seo_description.length}
                                            /500
                                        </span>
                                    </div>
                                    <InputError
                                        message={form.errors.seo_description}
                                    />
                                </div>
                            </FormSection>
                        </div>

                        {page && (
                            <p className="px-1 text-xs text-muted-foreground">
                                Last updated{' '}
                                {new Date(
                                    page.updated_at ?? Date.now(),
                                ).toLocaleString()}{' '}
                                ·{' '}
                                <Link
                                    href="/pages"
                                    className="underline underline-offset-2"
                                >
                                    All pages
                                </Link>
                            </p>
                        )}
                    </aside>
                </form>
            </div>
        </>
    );
}
