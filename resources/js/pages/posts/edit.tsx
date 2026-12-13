import { Head } from '@inertiajs/react';
import { PostForm } from '@/components/content/post-form';
import type { Option, PostItem } from '@/types';

type Props = {
    post: PostItem;
    categories: Option[];
    tags: Option[];
    authors: Option[];
    can: {
        publish: boolean;
        delete: boolean;
    };
};

export default function EditPost({
    post,
    categories,
    tags,
    authors,
    can,
}: Props) {
    return (
        <>
            <Head title={`Edit ${post.title}`} />
            <PostForm
                post={post}
                categories={categories}
                tags={tags}
                authors={authors}
                can={can}
            />
        </>
    );
}

EditPost.layout = {
    breadcrumbs: [
        { title: 'Posts', href: '/posts' },
        { title: 'Edit', href: '/posts' },
    ],
};
