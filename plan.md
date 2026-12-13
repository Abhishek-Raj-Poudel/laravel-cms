# IDA CMS — Review & Execution Plan

## 1. Current State Audit

A substantial portion of Phase 1 is already implemented across commits `84e5cc4` through `4cfa090` and documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md):

- **Authentication & Security**: Laravel Fortify (session auth, 2FA, passkeys), `EnsureUserIsActive` middleware, public registration disabled, permission-based RBAC (`roles`, `permissions`, `permission_role`, `Gate::before` for administrators), Form Requests, Policies, and `ContentSanitizer` (HTMLPurifier) on write.
- **Dashboard**: `DashboardController` + `resources/js/pages/dashboard.tsx` with page/post counts (published/draft), media storage stats, recent media uploads, scheduled posts, quick actions, and permission-gated activity feed.
- **Page Management**: `PageController`, `PageRequest`, `PagePolicy`, `PageResource`, `pages` migration, `pages/{index,create,edit}.tsx`, `preview.tsx`, SEO fields, slug generation, draft/publish status, template support, featured image via `MediaField`.
- **Blog Management**: `PostController`, `PostRequest`, `PostPolicy`, `PostResource`, `CategoryController`, `TagController`, `posts` + `categories` + `tags` + `post_tag`, TipTap `RichTextEditor` with `MediaPicker` (`data-media-id`), excerpt, SEO, publication scheduling, preview.
- **Media Library**: `MediaController` (including `browse` JSON endpoint for `MediaPicker`), `MediaFolderController`, `MediaTagController`, `MediaCollectionController`, `MediaService`, `MediaFolderService`, `ImageVariantService`, `MediaUsageService`, queued `ProcessMedia` job (WebP `thumb`/`medium`/`large` variants + dimension extraction), `MediaUploadDialog` (drag-and-drop, multi-file, progress bar, extension & size validation), `MediaPicker` (reusable single/multiple selection + inline upload), `MediaDetailDialog`, `MediaFolderDialog`, `MediaCollectionDialog`.
- **Users, Roles & Settings**: `UserController` (create/edit/deactivate), `RoleController` (permission matrix), `GeneralSettingsController` (site identity, logo/favicon via `MediaField`), `MediaSettingsController` (max upload MB, allowed extensions).

### Uncommitted Working-Tree Changes (Already in Progress)
- `Gate::authorize(...)` fixes across Media, Settings, and Taxonomy controllers.
- `MediaUsageService::syncSettings()` to track `logo_media_id` and `favicon_media_id` usage in `settings`, plus UUID-based variant matching in `referencedMediaIds()`.
- `MediaCollectionDialog` (`resources/js/components/media/media-collection-dialog.tsx`) wired into `resources/js/pages/media/index.tsx` for creating/editing/deleting collections.
- Removal of hard user deletion (`settings.users.destroy` route & UI button) in favor of `is_active` deactivation.
- `DashboardController` + `dashboard.tsx` gating `recentActivity` behind `activity.view`.
- `tests/Feature/AdminSmokeTest.php` and expanded tests in `DashboardTest.php`, `MediaLibraryTest.php`, and `CmsSettingsTest.php`.

---

## 2. Architecture & Phase 2 Readiness

- **Module Boundaries**: Thin controllers under domain namespaces (`Media/`, `Settings/`, `Taxonomy/`), declarative Form Requests, Policy/Gate authorization, and focused Services (`MediaService`, `MediaUsageService`, `ImageVariantService`, `MediaFolderService`, `SettingsService`, `ContentSanitizer`, `ActivityLogger`, `SlugService`).
- **Database & Extensibility**:
  - Virtual `media_folders` (adjacency list) keeps `/storage/media/{uuid}/...` URLs stable when moving assets.
  - Polymorphic `media_usages` (`usable_type`, `usable_id`, `field`) prevents accidental deletion of in-use assets and is ready for Phase 2 dynamic custom fields (`field_groups`, `fields`, `field_values`).
  - `settings` uses typed JSON key/value rows.

---

## 3. Remaining Phase 1 Gaps & Polish Tasks

1. **Media Metadata Completeness (`MediaResource`, `cms.ts`, `MediaDetailDialog`)**
   - Expose `path` (storage path) in `MediaResource` and `MediaItem` TypeScript type.
   - Display **File URL** (with a one-click Copy URL button) and **Storage path** in `MediaDetailDialog`.
2. **Media Upload Date Filtering (`resources/js/pages/media/index.tsx`)**
   - Backend `MediaController` already validates and filters by `from` and `to` dates, and passes `filters.from` / `filters.to` to Inertia.
   - Add clean `From` / `To` date inputs to the Media Library filter bar (and clear-filters support) so users can filter by upload date.
3. **Test Coverage & Verification**
   - Add assertions in `tests/Feature/Media/MediaLibraryTest.php` verifying `path` is returned in `MediaResource` and date filtering (`from`/`to`) works as expected.
   - Run `npm run types:check` (TypeScript verification).
   - Run `php artisan test` and `npm run build` (requires PHP CLI in environment; report status clearly if PHP is unavailable in the sandbox).

---

## 4. Execution Order

1. Update `app/Http/Resources/MediaResource.php` and `resources/js/types/cms.ts` to include `path`.
2. Update `resources/js/components/media/media-detail-dialog.tsx` to display File URL (with copy button) and Storage path.
3. Update `resources/js/pages/media/index.tsx` to expose `from` and `to` upload date filters.
4. Update `tests/Feature/Media/MediaLibraryTest.php` to cover `path` in resource output and date-range filtering.
5. Run `npm run types:check` and any available test/build checks, then summarize results.
