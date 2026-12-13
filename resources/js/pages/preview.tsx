import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Eye } from 'lucide-react';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { PreviewContent } from '@/types';

type Props = {
    content: PreviewContent;
    backUrl: string;
};

export default function Preview({ content, backUrl }: Props) {
    return (
        <>
            <Head title={`Preview — ${content.title}`}>
                {content.seo_description && (
                    <meta
                        name="description"
                        content={content.seo_description}
                    />
                )}
            </Head>

            <div className="flex min-h-screen flex-col bg-background text-foreground">
                <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-background/95 px-4 py-2.5 backdrop-blur">
                    <div className="flex items-center gap-2 text-sm">
                        <Eye className="size-4 text-muted-foreground" />
                        <span className="font-medium">Preview</span>
                        <span className="text-muted-foreground">
                            · Not visible to the public
                        </span>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href={backUrl}>
                            <ArrowLeft className="size-4" />
                            Back to editor
                        </Link>
                    </Button>
                </div>

                <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 md:px-6 md:py-14">
                    <article>
                        <header className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <StatusBadge status={content.status} />
                                {content.category && (
                                    <span>{content.category}</span>
                                )}
                                {content.published_at && (
                                    <>
                                        <span aria-hidden>·</span>
                                        <span>{content.published_at}</span>
                                    </>
                                )}
                                {content.author && (
                                    <>
                                        <span aria-hidden>·</span>
                                        <span>{content.author}</span>
                                    </>
                                )}
                            </div>

                            <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
                                {content.title}
                            </h1>

                            {content.excerpt && (
                                <p className="text-lg text-muted-foreground">
                                    {content.excerpt}
                                </p>
                            )}
                        </header>

                        {content.featured_image && (
                            <img
                                src={content.featured_image}
                                alt={content.title}
                                className="mt-8 w-full rounded-lg border object-cover"
                            />
                        )}

                        {content.html ? (
                            <div
                                className="mt-8 max-w-none text-[15px] leading-7 text-foreground [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-semibold [&_hr]:my-8 [&_img]:my-6 [&_img]:rounded-lg [&_li]:my-1 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-sm [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6"
                                dangerouslySetInnerHTML={{
                                    __html: content.html,
                                }}
                            />
                        ) : (
                            <p className="mt-8 rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                                This content has no body yet.
                            </p>
                        )}

                        {content.tags.length > 0 && (
                            <div className="mt-10 flex flex-wrap gap-1.5 border-t pt-4">
                                {content.tags.map((tag) => (
                                    <Badge
                                        key={tag}
                                        variant="secondary"
                                        className="font-normal"
                                    >
                                        {tag}
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </article>
                </main>
            </div>
        </>
    );
}
