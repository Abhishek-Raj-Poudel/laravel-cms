export type PaginatedLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginatedLink[];
};

export type MediaVariant = {
    name: string;
    url: string;
    width: number | null;
    height: number | null;
    size: number;
};

export type MediaTagRef = {
    id: number;
    name: string;
    slug?: string;
    media_count?: number;
};

export type MediaCollectionRef = {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    media_count?: number;
};

export type MediaItem = {
    id: number;
    uuid: string;
    display_name: string;
    original_name: string;
    title: string | null;
    alt_text: string | null;
    description: string | null;
    mime_type: string;
    extension: string;
    size: number;
    human_size: string;
    width: number | null;
    height: number | null;
    folder_id: number | null;
    path: string;
    url: string;
    thumb_url: string | null;
    preview_url: string | null;
    is_image: boolean;
    processed: boolean;
    usages_count: number;
    created_at: string | null;
    updated_at: string | null;
    tags: MediaTagRef[];
    collections: MediaCollectionRef[];
    variants: MediaVariant[];
};

export type MediaFolderNode = {
    id: number;
    name: string;
    parent_id: number | null;
    depth: number;
    media_count: number;
};

export type MediaLimits = {
    max_upload_mb: number;
    allowed_extensions: string[];
};

export type ContentStatusValue = 'draft' | 'published';
export type EffectiveStatusValue = 'draft' | 'published' | 'scheduled';

export type PageItem = {
    id: number;
    title: string;
    slug: string;
    template: string;
    content: string | null;
    status: ContentStatusValue;
    effective_status: EffectiveStatusValue;
    published_at: string | null;
    seo_title: string | null;
    seo_description: string | null;
    created_at: string | null;
    updated_at: string | null;
    featured_media: MediaItem | null;
    author: { id: number; name: string } | null;
    preview_url: string;
    edit_url: string;
};

export type PostItem = {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string | null;
    status: ContentStatusValue;
    effective_status: EffectiveStatusValue;
    published_at: string | null;
    seo_title: string | null;
    seo_description: string | null;
    category_id: number | null;
    author_id: number | null;
    created_at: string | null;
    updated_at: string | null;
    featured_media: MediaItem | null;
    category: { id: number; name: string } | null;
    author: { id: number; name: string } | null;
    tags: { id: number; name: string }[];
    preview_url: string;
    edit_url: string;
};

export type ContentListItem = {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    status: ContentStatusValue;
    effective_status: EffectiveStatusValue;
    published_at: string | null;
    updated_at: string | null;
    featured_media: MediaItem | null;
    author: string | null;
    category?: string | null;
    tags?: string[];
    preview_url: string;
    can_edit: boolean;
    can_delete: boolean;
};

export type CategoryItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    posts_count: number;
};

export type TagItem = {
    id: number;
    name: string;
    slug: string;
    posts_count: number;
};

export type RoleItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    is_system: boolean;
    users_count: number;
    permissions: number[];
};

export type PermissionItem = {
    id: number;
    name: string;
    slug: string;
    group: string;
};

export type UserItem = {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
    role: { id: number; name: string; slug: string } | null;
    two_factor_enabled: boolean;
    created_at: string | null;
};

export type Option = {
    id: number;
    name: string;
};

export type PreviewContent = {
    type: 'page' | 'post';
    title: string;
    html: string | null;
    excerpt: string | null;
    featured_image: string | null;
    published_at: string | null;
    status: EffectiveStatusValue;
    author: string | null;
    category: string | null;
    tags: string[];
    seo_title: string | null;
    seo_description: string | null;
};
