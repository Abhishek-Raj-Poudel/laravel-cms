import { Head } from '@inertiajs/react';
import { PageForm } from '@/components/content/page-form';
import type { PageItem } from '@/types';

type Props = {
    page: PageItem;
    can: {
        publish: boolean;
        delete: boolean;
    };
};

export default function EditPage({ page, can }: Props) {
    return (
        <>
            <Head title={`Edit ${page.title}`} />
            <PageForm page={page} can={can} />
        </>
    );
}

EditPage.layout = {
    breadcrumbs: [
        { title: 'Pages', href: '/pages' },
        { title: 'Edit', href: '/pages' },
    ],
};
