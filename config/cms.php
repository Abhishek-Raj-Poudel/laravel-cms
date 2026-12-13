<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default settings
    |--------------------------------------------------------------------------
    |
    | These values seed the settings table and act as fallbacks when a key is
    | missing. The Settings service merges database values over this array.
    |
    */

    'defaults' => [
        'site_name' => env('APP_NAME', 'IDA CMS'),
        'site_tagline' => 'Content management, simplified.',
        'logo_media_id' => null,
        'favicon_media_id' => null,
        'contact_email' => null,
        'posts_per_page' => 12,
        'media_max_upload_mb' => 20,
        'media_allowed_extensions' => [
            'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif',
            'mp4', 'webm',
            'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
            'txt', 'csv', 'zip',
        ],
        'default_seo_title' => null,
        'default_seo_description' => null,
    ],

    /*
    |--------------------------------------------------------------------------
    | Permissions
    |--------------------------------------------------------------------------
    |
    | Grouped permission catalogue used by the roles UI and the seeder. Keep
    | slugs stable: policies reference them directly.
    |
    */

    'permissions' => [
        'Content' => [
            'pages.view' => 'View pages',
            'pages.create' => 'Create pages',
            'pages.update' => 'Edit any page',
            'pages.update.own' => 'Edit own pages',
            'pages.delete' => 'Delete any page',
            'pages.delete.own' => 'Delete own pages',
            'pages.publish' => 'Publish pages',
            'posts.view' => 'View posts',
            'posts.create' => 'Create posts',
            'posts.update' => 'Edit any post',
            'posts.update.own' => 'Edit own posts',
            'posts.delete' => 'Delete any post',
            'posts.delete.own' => 'Delete own posts',
            'posts.publish' => 'Publish posts',
        ],
        'Taxonomy' => [
            'taxonomy.manage' => 'Manage categories and tags',
        ],
        'Media' => [
            'media.view' => 'View media library',
            'media.upload' => 'Upload media',
            'media.update' => 'Edit media metadata',
            'media.delete' => 'Delete media',
            'media.folders.manage' => 'Manage folders, tags and collections',
        ],
        'Administration' => [
            'users.manage' => 'Manage users',
            'roles.manage' => 'Manage roles and permissions',
            'settings.manage' => 'Manage CMS settings',
            'activity.view' => 'View activity log',
        ],
    ],

    'roles' => [
        'administrator' => [
            'name' => 'Administrator',
            'description' => 'Full access to every part of the CMS.',
        ],
        'editor' => [
            'name' => 'Editor',
            'description' => 'Manages content, media and taxonomy, including publishing.',
        ],
        'author' => [
            'name' => 'Author',
            'description' => 'Creates and edits their own content and uploads media.',
        ],
    ],

    'media' => [
        'disk' => 'public',
        'variants' => [
            'thumb' => ['width' => 480, 'quality' => 78],
            'medium' => ['width' => 1200, 'quality' => 82],
            'large' => ['width' => 2000, 'quality' => 82],
        ],
        'image_mimes' => ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'],
        'safe_extensions' => [
            'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif',
            'mp4', 'webm', 'mp3', 'wav',
            'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
            'txt', 'csv', 'zip',
        ],
    ],

];
