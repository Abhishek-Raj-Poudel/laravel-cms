import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ExternalLink, Save, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormSection } from '@/components/form-section';
import { MediaField } from '@/components/media-field';
import { PageHeader } from '@/components/page-header';
import { RichTextEditor } from '@/components/rich-text-editor';
import { TagSelect } from '@/components/tag-select';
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
    Option,
    PostItem,
} from '@/types';

type Props = {
    post?: PostItem;
    categories: Option[];
    tags: Option[];
    authors: Option[];
    defaults?: {
        author_id: number;
        seo_title: string | null;
        seo_description: string | null;
    };
    can: {
        publish: boolean;
        delete?: boolean;
    };
};

export function PostForm({
    post,
    categories,
    tags,
    authors,
    defaults,
    can,
}: Props) {
    const [slugTouched, setSlugTouched] = useState(Boolean(post?.slug));

    const form = useForm({
        title: post?.title ?? '',
        slug: post?.slug ?? '',
        excerpt: post?.excerpt ?? '',
        content: post?.content ?? '',
        status: post?.status ?? 'draft',
        published_at: toDateTimeInput(post?.published_at),
        category_id: post?.category_id ? String(post.category_id) : '',
        author_id: post?.author_id
            ? String(post.author_id)
            : defaults?.author_id
              ? String(defaults.author_id)
              : '',
        tags: (post?.tags ?? []).map((tag) => tag.id),
        featured_media: (post?.featured_media ?? null) as MediaItem | null,
        seo_title: post?.seo_title ?? defaults?.seo_title ?? '',
        seo_description:
            post?.seo_description ?? defaults?.seo_description ?? '',
    });

    const isPublished = post?.status === 'published';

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
            excerpt: data.excerpt || null,
            content: data.content,
            status: data.status,
            published_at: data.published_at || null,
            category_id: data.category_id ? Number(data.category_id) : null,
            author_id: data.author_id ? Number(data.author_id) : null,
            tags: data.tags,
            featured_media_id: data.featured_media?.id ?? null,
            seo_title: data.seo_title || null,
            seo_description: data.seo_description || null,
        }));

        const options = { preserveScroll: true };

        if (post) {
            form.patch(`/posts/${post.id}`, options);
        } else {
            form.post('/posts', options);
        }
    }

    return (
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
            <PageHeader
                title={post ? 'Edit post' : 'Create post'}
                description={
                    post
                        ? 'Update this article, its taxonomy, and publishing details.'
                        : 'Write a new article and publish it when it is ready.'
                }
                actions={
                    <>
                        {post && (
                            <Button variant="outline" asChild>
                                <a
                                    href={post.preview_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <ExternalLink className="size-4" />
                                    Preview
                                </a>
                            </Button>
                        )}
                        {post && can.delete && (
                            <ConfirmDialog
                                trigger={
                                    <Button variant="outline">
                                        <Trash2 className="size-4" />
                                        Delete
                                    </Button>
                                }
                                title={`Delete “${post.title}”?`}
                                description="This post will be removed permanently."
                                onConfirm={() =>
                                    router.delete(`/posts/${post.id}`)
                                }
                            />
                        )}
                        <Button
                            type="submit"
                            form="post-form"
                            disabled={form.processing}
                        >
                            <Save className="size-4" />
                            {post ? 'Save changes' : 'Create post'}
                        </Button>
                    </>
                }
            />

            <form
                id="post-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
            >
                <div className="min-w-0 space-y-6">
                    <div className="space-y-4 rounded-lg border bg-card p-5">
                        <div className="grid gap-1.5">
                            <Label htmlFor="post-title">Title</Label>
                            <Input
                                id="post-title"
                                value={form.data.title}
                                onChange={(event) =>
                                    form.setData('title', event.target.value)
                                }
                                placeholder="How we approach content design"
                                className="text-base"
                                autoFocus
                            />
                            <InputError message={form.errors.title} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="post-slug">Slug</Label>
                            <div className="flex items-center gap-1.5">
                                <span className="text-sm text-muted-foreground">
                                    /
                                </span>
                                <Input
                                    id="post-slug"
                                    value={form.data.slug}
                                    onChange={(event) => {
                                        setSlugTouched(true);
                                        form.setData(
                                            'slug',
                                            event.target.value,
                                        );
                                    }}
                                    placeholder="content-design"
                                />
                            </div>
                            <InputError message={form.errors.slug} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="post-excerpt">Excerpt</Label>
                            <Textarea
                                id="post-excerpt"
                                rows={2}
                                value={form.data.excerpt}
                                onChange={(event) =>
                                    form.setData(
                                        'excerpt',
                                        event.target.value,
                                    )
                                }
                                placeholder="A short summary shown in listings. Generated from the content when left empty."
                                maxLength={1000}
                            />
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Optional.</span>
                                <span>{form.data.excerpt.length}/1000</span>
                            </div>
                            <InputError message={form.errors.excerpt} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Content</Label>
                        <RichTextEditor
                            value={form.data.content}
                            onChange={(html) =>
                                form.setData('content', html)
                            }
                            placeholder="Write your post…"
                        />
                        <InputError message={form.errors.content} />
                    </div>
                </div>

                <aside className="space-y-4">
                    <div className="space-y-4 rounded-lg border bg-card p-5">
                        <FormSection
                            title="Publishing"
                            description="Visibility, schedule, and authorship."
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
                                                !can.publish && !isPublished
                                            }
                                        >
                                            Published
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.status} />
                                {!can.publish && (
                                    <p className="text-xs text-muted-foreground">
                                        You can save drafts. An editor or
                                        administrator publishes posts.
                                    </p>
                                )}
                            </div>

                            {form.data.status === 'published' && (
                                <div className="grid gap-1.5">
                                    <Label htmlFor="post-published-at">
                                        Publish date
                                    </Label>
                                    <Input
                                        id="post-published-at"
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
                                        A future date schedules the post.
                                    </p>
                                    <InputError
                                        message={form.errors.published_at}
                                    />
                                </div>
                            )}

                            <div className="grid gap-1.5">
                                <Label>Author</Label>
                                <Select
                                    value={form.data.author_id}
                                    onValueChange={(value) =>
                                        form.setData('author_id', value)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select author" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {authors.map((author) => (
                                            <SelectItem
                                                key={author.id}
                                                value={String(author.id)}
                                            >
                                                {author.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.author_id} />
                            </div>
                        </FormSection>
                    </div>

                    <div className="space-y-4 rounded-lg border bg-card p-5">
                        <FormSection
                            title="Taxonomy"
                            description="Group this post by category and tags."
                        >
                            <div className="grid gap-1.5">
                                <Label>Category</Label>
                                <Select
                                    value={form.data.category_id || 'none'}
                                    onValueChange={(value) =>
                                        form.setData(
                                            'category_id',
                                            value === 'none' ? '' : value,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Uncategorized" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Uncategorized
                                        </SelectItem>
                                        {categories.map((category) => (
                                            <SelectItem
                                                key={category.id}
                                                value={String(category.id)}
                                            >
                                                {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError
                                    message={form.errors.category_id}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label>Tags</Label>
                                <TagSelect
                                    options={tags}
                                    value={form.data.tags}
                                    onChange={(ids) =>
                                        form.setData('tags', ids)
                                    }
                                />
                                <InputError message={form.errors.tags} />
                            </div>
                        </FormSection>
                    </div>

                    <div className="space-y-4 rounded-lg border bg-card p-5">
                        <FormSection
                            title="Featured image"
                            description="Used in listings and social cards."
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
                                <Label htmlFor="post-seo-title">
                                    SEO title
                                </Label>
                                <Input
                                    id="post-seo-title"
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
                                    <span>Defaults to the post title.</span>
                                    <span>
                                        {form.data.seo_title.length}/255
                                    </span>
                                </div>
                                <InputError message={form.errors.seo_title} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="post-seo-description">
                                    Meta description
                                </Label>
                                <Textarea
                                    id="post-seo-description"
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
                                    <span>Aim for 120–160 characters.</span>
                                    <span>
                                        {form.data.seo_description.length}/500
                                    </span>
                                </div>
                                <InputError
                                    message={form.errors.seo_description}
                                />
                            </div>
                        </FormSection>
                    </div>

                    {post && (
                        <p className="px-1 text-xs text-muted-foreground">
                            Last updated{' '}
                            {new Date(
                                post.updated_at ?? Date.now(),
                            ).toLocaleString()}{' '}
                            ·{' '}
                            <Link
                                href="/posts"
                                className="underline underline-offset-2"
                            >
                                All posts
                            </Link>
                        </p>
                    )}
                </aside>
            </form>
        </div>
    );
}
