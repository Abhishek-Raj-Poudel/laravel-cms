# IDA CMS

A modular client content management system built with Laravel, Inertia, React, TypeScript,
Tailwind CSS and shadcn/ui. Phase 1 ships authentication, a dashboard, pages, a blog with
categories and tags, roles and permissions, CMS settings, and a first-class media library with
usage tracking.

## Stack

- Laravel 13 / PHP 8.4+
- MySQL or MariaDB (SQLite is used for the test suite)
- Inertia.js 3 + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui + Lucide icons
- TipTap rich text editor
- Intervention Image + queued WebP variant generation
- Pest feature tests

## Requirements

- PHP 8.4 or newer with the usual Laravel extensions (`gd` is needed for image variants)
- Composer
- Node.js 20+ and npm
- MySQL 8+ or MariaDB 10.6+

## Setup

```bash
composer install
cp .env.example .env

# Configure DB_* in .env, then:
php artisan key:generate
php artisan migrate --seed
php artisan storage:link

npm install
npm run build
```

The seeder creates the permission catalogue, the Administrator / Editor / Author roles, default
CMS settings and an administrator account:

```text
admin@idacms.test / password
```

Override the seeded account with `CMS_ADMIN_NAME`, `CMS_ADMIN_EMAIL` and `CMS_ADMIN_PASSWORD`
before running the seeder.

Public registration and email verification are disabled; administrators create users from
**Settings → Users**.

## Local development

```bash
# App server
php artisan serve

# Frontend with hot reload
npm run dev

# Media variants are generated on the queue
php artisan queue:work
```

Uploaded originals and derived images live on the `public` disk. Run `php artisan storage:link`
once so `/storage/...` URLs resolve. The media pipeline writes:

```text
media/{uuid}/original.{ext}
media/{uuid}/thumb.webp    (480px wide)
media/{uuid}/medium.webp   (1200px wide)
media/{uuid}/large.webp    (2000px wide)
```

Images smaller than a target width are not upscaled, so not every asset has all three variants.
Run a queue worker whenever you upload images; tests use the synchronous queue.

## Commands

```bash
php artisan test            # Pest feature tests
npm run types:check         # TypeScript gate
npm run build               # Production assets
php artisan migrate:fresh --seed --force
```

## Modules

- **Dashboard** — content counts, storage usage, recent media, activity feed, scheduled posts.
- **Pages** — CRUD, drafts/publishing, templates, slug, sanitized rich content, SEO, featured
  image, preview.
- **Blog** — posts with category, tags, author, excerpt, featured image, SEO, scheduling,
  drafts/publishing and preview.
- **Media** — multi-upload with progress, drag and drop, grid/list views, search and filters,
  virtual folders, tags, collections, metadata, usage counts, deletion guards and a reusable
  picker used by page and post forms.
- **People** — users, activation, role assignment and a role/permission matrix.
- **Settings** — site identity, branding media, media upload limits, default SEO.

Rich text is sanitized on write with HTMLPurifier. Editor images carry `data-media-id`, and the
media usage service scans sanitized HTML plus featured images so in-use assets cannot be deleted.

## Roles

| Permission group | Administrator | Editor | Author |
| --- | --- | --- | --- |
| Pages | all | all + publish | view / create / update own |
| Posts | all | all + publish | view / create / update own |
| Media | all | all | view / upload |
| Taxonomy | yes | yes | no |
| Users / Roles / Settings | yes | no | no |

Administrators bypass every gate via `Gate::before`. Publishing is a separate permission from
editing, and ownership permissions (`*.update.own`, `*.delete.own`) are enforced in policies.

## Architecture notes

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the database plan, module boundaries, media
pipeline, authorization matrix and the Phase 2 custom-fields extension path.
