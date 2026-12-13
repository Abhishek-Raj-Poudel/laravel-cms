import { Head } from '@inertiajs/react';
import { PageForm } from '@/components/content/page-form';

type Props = {
    defaults: {
        template: string;
        seo_title: string | null;
        seo_description: string | null;
    };
    can: {
        publish: boolean;
    };
};

export default function CreatePage({ defaults, can }: Props) {
    return (
        <>
            <Head title="Create page" />
            <PageForm defaults={defaults} can={can} />
        </>
    );
}

CreatePage.layout = {
    breadcrumbs: [
        { title: 'Pages', href: '/pages' },
        { title: 'Create', href: '/pages/create' },
    ],
};
