import { Head } from '@inertiajs/react';
import { PostForm } from '@/components/content/post-form';
import type { Option } from '@/types';

type Props = {
    categories: Option[];
    tags: Option[];
    authors: Option[];
    defaults: {
        author_id: number;
        seo_title: string | null;
        seo_description: string | null;
    };
    can: {
        publish: boolean;
    };
};

export default function CreatePost({
    categories,
    tags,
    authors,
    defaults,
    can,
}: Props) {
    return (
        <>
            <Head title="Create post" />
            <PostForm
                categories={categories}
                tags={tags}
                authors={authors}
                defaults={defaults}
                can={can}
            />
        </>
    );
}

CreatePost.layout = {
    breadcrumbs: [
        { title: 'Posts', href: '/posts' },
        { title: 'Create', href: '/posts/create' },
    ],
};
