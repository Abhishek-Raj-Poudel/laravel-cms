import { Head, useForm } from '@inertiajs/react';
import { FormSection } from '@/components/form-section';
import { MediaField } from '@/components/media-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { MediaItem } from '@/types';

type Settings = {
    site_name: string;
    site_tagline: string | null;
    contact_email: string | null;
    logo_media_id: number | string | null;
    favicon_media_id: number | string | null;
    posts_per_page: number | string;
    default_seo_title: string | null;
    default_seo_description: string | null;
};

type Props = {
    settings: Settings;
    logo: MediaItem | null;
    favicon: MediaItem | null;
};

export default function GeneralSettings({ settings, logo, favicon }: Props) {
    const form = useForm({
        site_name: settings.site_name ?? '',
        site_tagline: settings.site_tagline ?? '',
        contact_email: settings.contact_email ?? '',
        logo_media_id: (settings.logo_media_id ?? null) as number | null,
        favicon_media_id: (settings.favicon_media_id ?? null) as number | null,
        posts_per_page: Number(settings.posts_per_page ?? 9),
        default_seo_title: settings.default_seo_title ?? '',
        default_seo_description: settings.default_seo_description ?? '',
        logo: logo as MediaItem | null,
        favicon: favicon as MediaItem | null,
    });

    function submit() {
        form.transform((data) => ({
            site_name: data.site_name,
            site_tagline: data.site_tagline || null,
            contact_email: data.contact_email || null,
            logo_media_id: data.logo?.id ?? null,
            favicon_media_id: data.favicon?.id ?? null,
            posts_per_page: Number(data.posts_per_page),
            default_seo_title: data.default_seo_title || null,
            default_seo_description: data.default_seo_description || null,
        }));

        form.patch('/settings/general', { preserveScroll: true });
    }

    return (
        <>
            <Head title="General settings" />
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="space-y-6"
            >
                <div>
                    <h2 className="text-lg font-semibold">
                        General settings
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Site identity, contact details, and search defaults.
                    </p>
                </div>

                <FormSection
                    title="Site identity"
                    description="Shown in the browser tab, emails, and metadata."
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="site-name">Site name</Label>
                        <Input
                            id="site-name"
                            value={form.data.site_name}
                            onChange={(event) =>
                                form.setData('site_name', event.target.value)
                            }
                        />
                        <InputError message={form.errors.site_name} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="site-tagline">Tagline</Label>
                        <Input
                            id="site-tagline"
                            value={form.data.site_tagline}
                            onChange={(event) =>
                                form.setData(
                                    'site_tagline',
                                    event.target.value,
                                )
                            }
                        />
                        <InputError message={form.errors.site_tagline} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="contact-email">Contact email</Label>
                        <Input
                            id="contact-email"
                            type="email"
                            value={form.data.contact_email}
                            onChange={(event) =>
                                form.setData(
                                    'contact_email',
                                    event.target.value,
                                )
                            }
                        />
                        <InputError message={form.errors.contact_email} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Logo</Label>
                        <MediaField
                            value={form.data.logo}
                            onChange={(media) => form.setData('logo', media)}
                            label="Choose logo"
                        />
                        <InputError message={form.errors.logo_media_id} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Favicon</Label>
                        <MediaField
                            value={form.data.favicon}
                            onChange={(media) =>
                                form.setData('favicon', media)
                            }
                            label="Choose favicon"
                            hint="A square PNG or ICO works best."
                        />
                        <InputError message={form.errors.favicon_media_id} />
                    </div>
                </FormSection>

                <FormSection
                    title="Blog"
                    description="Controls the public blog listing."
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="posts-per-page">
                            Posts per page
                        </Label>
                        <Input
                            id="posts-per-page"
                            type="number"
                            min={1}
                            max={50}
                            value={form.data.posts_per_page}
                            onChange={(event) =>
                                form.setData(
                                    'posts_per_page',
                                    Number(event.target.value),
                                )
                            }
                            className="w-32"
                        />
                        <InputError message={form.errors.posts_per_page} />
                    </div>
                </FormSection>

                <FormSection
                    title="Default SEO"
                    description="Fallbacks used when content has no custom metadata."
                >
                    <div className="grid gap-1.5">
                        <Label htmlFor="default-seo-title">SEO title</Label>
                        <Input
                            id="default-seo-title"
                            value={form.data.default_seo_title}
                            onChange={(event) =>
                                form.setData(
                                    'default_seo_title',
                                    event.target.value,
                                )
                            }
                        />
                        <InputError
                            message={form.errors.default_seo_title}
                        />
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="default-seo-description">
                            Meta description
                        </Label>
                        <Textarea
                            id="default-seo-description"
                            rows={3}
                            value={form.data.default_seo_description}
                            onChange={(event) =>
                                form.setData(
                                    'default_seo_description',
                                    event.target.value,
                                )
                            }
                        />
                        <InputError
                            message={form.errors.default_seo_description}
                        />
                    </div>
                </FormSection>

                <div className="flex items-center gap-2">
                    <Button type="submit" disabled={form.processing}>
                        Save settings
                    </Button>
                    <span className="text-xs text-muted-foreground">
                        Changes apply immediately.
                    </span>
                </div>
            </form>
        </>
    );
}

GeneralSettings.layout = {
    breadcrumbs: [{ title: 'Settings', href: '/settings/general' }],
};
