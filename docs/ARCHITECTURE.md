# IDA CMS — Architecture

A reusable, multi-client content management system built as a Laravel + Inertia monolith.
Phase 1 is fully functional; Phase 2 (dynamic fields, custom content types) is anticipated by
the content, media-usage and settings foundations, not implemented prematurely.

## 1. Guiding decisions

| Decision | Reason |
| --- | --- |
| Laravel + Inertia SPA, no separate API app | One deployment, shared session auth/CSRF, server-driven validation. A small JSON endpoint is used only for the media picker's fast browsing. |
| Modular monolith (`app/Http/Controllers/{Pages,Media,...}`) | Modules are separated by domain, not by a premature microservice/DDD layer. |
| Thin controllers → Form Requests → Services | Validation and authorization are declarative; multi-step work (uploads, usage tracking, image variants) lives in services and queued jobs. |
| Permission-based RBAC (custom, small) | Roles + permissions tables are enough for Phase 1 and avoid a large dependency. `Gate::before` grants administrators everything. |
| Custom media library | The media module is the product's centerpiece. It owns files, variants, folders, tags, collections and usage records. No generic media package can model usage and picker UX the way this CMS needs. |
| Public disk + generated derivation files | Client websites consume stable `/storage/media/...` URLs. Originals are never mutated. |
| HTML content sanitized at the boundary | Rich text is stored as sanitized HTML. React never renders raw user HTML elsewhere. Sanitizing on write keeps reads cheap and safe. |

## 2. Module boundaries

```
Auth            Fortify (session, 2FA, passkeys). Public registration disabled.
Dashboard       Read-only aggregation across modules + activity feed.
Pages           Page CRUD, publishing, SEO, featured image, preview.
Blog            Posts + categories + tags + scheduling + SEO + preview.
Media           Upload, browse, metadata, folders, tags, collections,
                variants, usage tracking, reusable picker.
People          Users + roles + permission matrix.
Settings        Key/value CMS settings (general, branding, media limits, SEO).
```

Shared kernel: `SettingsService`, `ContentSanitizer`, `ActivityLogger`, `SlugGenerator`,
`MediaUsageService`, `MediaService`, `ImageVariantService`, `ProcessMedia` job.

## 3. Database

```
roles 1─* users            users.role_id (nullable, nullOnDelete)
roles *─* permissions      permission_role

media_folders (self-parent adjacency list)
media                      folder_id, uploaded_by, path, metadata, processed_at
media_variants             media_id, name, format, path, width, height, size
media_tags *─* media       via media_tag
media_collections *─* media via media_collection
media_usages               media_id, usable_type/usable_id, field (polymorphic)

pages                      status, published_at, featured_media_id, SEO, created_by
categories 1─* posts       category_id nullable
tags *─* posts             post_tag

settings                   key/value JSON + type + group
activities                 user_id, event, subject morph, description, properties
```

Naming and deletion rules:

- `media_usages` blocks deletion of an in-use asset (featured image, content image).
- Deleting a page/post removes its usage rows in a model `deleting` hook.
- Deleting a folder is refused while it contains assets or child folders.
- Users are never hard-deleted from the UI; they are deactivated (`is_active`).
- Media files are deleted only after the usage check and inside the controller transaction boundary.

## 4. Media pipeline

1. `MediaUploadRequest` validates count, size and extension against live CMS settings.
2. `MediaService::store()` generates a UUID, writes `media/{uuid}/original.{ext}` on the public
   disk, extracts dimensions/checksum, creates the `media` row, records activity and dispatches
   `ProcessMedia` **after commit**.
3. `ProcessMedia` (queued) generates WebP variants (`thumb` 480, `medium` 1200, `large` 2000),
   records dimensions, and marks `processed_at`. Originals stay untouched.
4. `MediaResource` exposes `url`, `thumb_url`, `preview_url`, dimensions and usage count to React.
5. The reusable `MediaPicker` browses `GET /media/browse` (JSON, paginated, filterable) and can
   upload inline. It returns selection to the caller; no module-specific picker exists.
6. `MediaUsageService::sync()` reads `featured_media_id` and `data-media-id` attributes from
   sanitized HTML, so content images are tracked. The editor writes that attribute.

Folders are virtual (DB only) so moving assets never rewrites files or breaks URLs.
Collections are curated cross-folder sets; tags are lightweight labels.

## 5. Content model & Phase 2 readiness

Pages/posts currently use sanitized HTML (`content`) plus a `template` on pages. Phase 2 will add
`field_groups`, `fields`, `field_values` and a content-type definition layer. Because:

- content rows already carry a stable `id`, `type`-like module boundary and JSON-free migration path,
- the sanitizer/usage services operate on a field abstraction (`MediaUsageService` accepts
  `(Model $owner, array $mediaIds, array $fields)` internally),
- the media picker is a standalone component that any field renderer can mount,
- settings are typed JSON values,

custom fields can be added without rewriting pages, posts or media. Repeaters/relations will store
structured JSON in `field_values`, which is an additive migration.

Known Phase 1 limitations (intentional): single category per post; no revision history; no
client-level multi-tenancy (deploy one CMS instance per client); scheduled publishing is a query
scope + label rather than an auto-flip job; rich text images are tracked only when inserted
through the picker/editor.

## 6. Authorization matrix

| Permission group | Administrator | Editor | Author |
| --- | --- | --- | --- |
| Pages | all | all + publish | view/create/update own |
| Posts | all | all + publish | view/create/update own |
| Media | all | all | view/upload |
| Taxonomy | yes | yes | no |
| Users/Roles/Settings | yes | no | no |

Author ownership is enforced inside policies (`*.update.own` / `*.delete.own`).
Publishing is a separate permission from editing.

## 7. Frontend structure

```
resources/js/
  components/ui/           shadcn primitives
  components/              shared admin patterns, media picker/upload/detail, rich text editor
  components/content/      page and post forms
  layouts/                 app shell
  pages/                   module pages (pages/, posts/, media/, settings/, taxonomy/)
  types/cms.ts             shared API/Inertia types
```

Forms use `useForm` with server-side Form Request errors. Destructive actions always go through a
confirmation dialog. Media picker usage is declarative (`<MediaPickerField value={...} onChange=...>`).

## 8. Testing strategy

Pest feature tests cover auth gates, authorization (author vs editor vs admin), page/post CRUD &
publishing, media upload validation and usage-protected deletion, picker endpoint filters, settings
persistence, role assignment and post scheduling. Upload tests use the synchronous queue so variant
generation and storage assertions run in-process.
