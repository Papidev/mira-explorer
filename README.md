# Mira Explorer

Next.js 16 + React 19 visit companion for history, art, and culture. The map helps visitors choose a place; its Story explains why it matters.

## Brand assets

City landmark icons follow the approved Rome architectural line style. See [City logos](docs/city-logos.md) for drawing, color, and verification guidance.

The shared `MiraLogo` component supplies the bird and Fraunces wordmark in the home and map headers and the home footer. Set `tone="light"` for a light surface (black bird, yellow wing) or `tone="dark"` for a dark surface (yellow bird, black wing); choose the tone from the actual surface rather than the operating system preference. The SVG browser icon adapts its palette to the browser color scheme.

Frozen logo alternatives A and the original C are preserved in `artifacts/logo-studies/`. The complete comparison prototype and the palette decision are archived on [`feat/mira-logo-prototype-archive`](https://github.com/Papidev/mira-explorer/tree/feat/mira-logo-prototype-archive) at `eb34c6f`; prototype controls are excluded from the application.

Typography uses two bundled families: Inter (`font-sans`) for body text and controls, and Fraunces (`font-serif`) for the wordmark and display titles. Both are configured once in the root layout with `next/font/google`, which self-hosts only the Latin subset. Public screens share these roles using standard Tailwind utilities:

| Role                          | Utilities                                            |
| ----------------------------- | ---------------------------------------------------- |
| Section title                 | `font-serif text-3xl tracking-tight sm:text-4xl`     |
| Card, panel, and detail title | `font-serif text-2xl/7 tracking-tight`               |
| Map popover title             | `font-serif text-xl/6 tracking-tight`                |
| Body and Story text           | `text-base/7`                                        |
| Supporting copy and metadata  | `text-sm/6`                                          |
| Caption                       | `text-xs/5`                                          |
| Section label                 | `text-xs/5 font-semibold tracking-[0.2em] uppercase` |

The home hero and wordmark keep their larger display sizes. Controls retain Inter and their compact sizing.

Markdown in Stories and biographies uses Tailwind Typography (`prose prose-zinc`) in `StoryText/Markdown.tsx`. The plugin owns paragraph, list, quote, and link spacing; local modifiers retain Mira's fonts and accent colors. Keep `prose` scoped to rendered Markdown so it does not restyle the surrounding cards, metadata, or controls.

The [Mira color palette](docs/product/color-palette.md) lists the brand, content, feedback, and map category colors and explains where to use them.

The short yellow stroke below the detail drawer title is an approved Mira brand motif. Reuse it sparingly below important page, panel, or section titles to give them emphasis on a neutral background. Prefer this restrained accent over a full-width tinted title band; do not add it to every heading. Match the drawer reference: `mt-3 block h-1 w-10 rounded-full bg-brand`, left-aligned with the title, with `aria-hidden="true"` because it is decorative.

## Getting Started

Use **pnpm only**.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Installation activates Husky: staged files are formatted with Prettier and staged JS/TS checked/fixed with ESLint. Select checks according to [Testing & Verification](AGENTS.md#testing--verification).

| Route          | Purpose                   |
| -------------- | ------------------------- |
| `/`            | Project home.             |
| `/rome`        | Visitor map.              |
| `/rome/<slug>` | Map with POI detail open. |

| Script               | Purpose                                           |
| -------------------- | ------------------------------------------------- |
| `pnpm dev`           | Local server; generate the public snapshot first. |
| `pnpm build`         | Generate the snapshot and production build.       |
| `pnpm catalog:build` | Rebuild the snapshot independently.               |
| `pnpm start`         | Run the production server.                        |
| `pnpm lint`          | ESLint.                                           |

## Publication and deployment

CI skips dependency installation and application checks when every changed file
is under `docs/` or is `README.md` or `AGENTS.md`. The required `ci` check still
completes successfully. Other changes and manually dispatched runs use the full
CI workflow.

### Excluding your browser from Web Analytics

To exclude your own visits, open the deployed site and run this in the browser console:

```js
localStorage.setItem("va-disable", "true");
```

Reload the page. Future analytics events are discarded while this flag is set.
This applies only to that browser profile and origin; repeat it on other browsers,
devices, or domains. Clearing site data removes the exclusion. Previously collected
visits remain in the analytics data.

To enable tracking again, run:

```js
localStorage.removeItem("va-disable");
```

### Application versions

Application releases use Changesets. Each application PR includes one version
increment before merging, so Vercel deploys the prepared version from `main`.
The initial tracked release establishes the existing `0.1.0` as the baseline;
the increment requirement applies to subsequent application changes.
Use `patch` for fixes and small content/UI updates, `minor` for new features, and
`major` for incompatible changes. Internal documentation, `.gitignore`, and changes limited to
GitHub Actions workflows (including action dependency updates) and the other
CI/release automation files allowed by `scripts/check-release.mjs` do not
require an increment. Changes limited to dependency sections in `package.json`
and the pnpm lockfile also do not require an application release. Other manifest
changes, such as scripts or engines, still require a release. Versions remain
`0.x` during initial development.

```bash
pnpm changeset
pnpm release:version
pnpm release:check
```

Write the changeset summary in English. Run the version command after aligning
with current `main`; it consumes pending changesets and updates `package.json`
and `CHANGELOG.md`. Commit both files with the application change. If another
release merges first, regenerate your increment from the new version while
preserving the merged changelog history. CI checks the bump and changelog before
merge and creates a `v<version>` Git tag after CI passes on `main`.

The application version is visible in the home footer and the Rome map header.

`GET /api/version` returns the version and full commit SHA embedded in the build.
The SHA comes from `VERCEL_GIT_COMMIT_SHA`, then `GITHUB_SHA`, then the local Git
checkout; it is `null` when unavailable. This endpoint identifies the running
artifact. A release tag identifies its source commit and does not confirm that
Vercel deployment succeeded. Preview deploys can have the same version with
different commit SHAs. No npm publishing or additional secrets are required.

Dependabot updates use the normal pull request CI without generating a Changeset,
version bump, changelog entry, or release commit. CI still runs lint, tests,
build, and production startup checks for package and lockfile updates. Dependency
updates deploy with the existing app version; `/api/version` identifies each
build by its commit SHA. Application changes included alongside dependency
updates still require a release. Run `node --test scripts/check-release.tests.mjs`
to verify the release policy against temporary Git repositories.

The `Dependabot auto-merge` workflow enables squash auto-merge for verified
Dependabot patch and minor updates; major updates require manual review.
Enable **Allow auto-merge** in repository settings and require the `ci` status
check on `main` so GitHub waits for CI before merging. Required reviews still
apply. The workflow reads PR metadata without checking out or executing PR code.

### Visitor content deployment

The Rome map combines published online content from Supabase with the build-generated local public catalog. Online publications replace the entire matching local POI; local-only POIs retain their existing Story, image and People. Matching uses the POI ID or Wikidata identity, never its mutable display name. Confirmed online removals suppress matching local entries. Imported metadata without a published online or eligible local Story remains hidden. The homepage reads its cover and discoveries from the same online content, by slug, and hides them when the online read fails.

Configure `CONTENT_DATABASE_URL` and `CONTENT_DATABASE_CA` in the Next.js environment (locally in `.env.local`, and on Vercel). See [server configuration](docs/admin-content-api.md#server-configuration). Visitors never receive database credentials or the admin Bearer token. The admin write API also requires `CONTENT_API_TOKEN`; visitor reads do not use it.

The map loads online preview fields (name, coordinates, categories, introduction and selected image) and merges them with eligible local POIs and category definitions. An online empty gallery stays empty and shows an image placeholder; local images are never used to fill it. Opening a Story uses `/api/pois/<city>/<poiId>/dialog-content`. A local slug that matches an online publication resolves to that online UUID. Otherwise it opens the local Story. A missing or failed online detail never falls back to that POI's local Story.

Visitor links use `/rome/colosseum`, `/rome?person=vespasian`, or `/rome/colosseum?person=vespasian`. Opening a Person from a POI keeps that POI in the URL; Back to the place or closing the Person removes only `person`. Browser Back/Forward restores both selections. Legacy `?poi=` and `?poiId=` links, POI IDs in the path, and local-catalog aliases permanently redirect to the canonical path; unknown places redirect to `/rome`. While online content is unavailable, links are left as they are. Other query parameters and the hash are preserved.

Online POI slugs are unique per city; Person slugs are global. Slugs are assigned once from the English Wikipedia title (Italian/title-name fallback) for POIs and the saved profile name for People. Accents and punctuation are normalized; homonyms receive numeric suffixes. Renames, regeneration and catalog removal do not release or change assigned slugs. Local-only catalog IDs already provide stable readable slugs.

Before deploying URL support, apply [`006-public-slugs.sql`](src/server/content/schema/006-public-slugs.sql) with the schema owner. It adds slug columns, uniqueness constraints, assignment triggers and an ordered backfill for existing identities; it does not regenerate or remove editorial content. It is not run by the application. Apply it once through the schema migration process, then deploy Explorer. Rolling back the application leaves these additive columns in place. The migration was applied online and independently verified on 2026-11-01; existing editorial content was preserved.

Before deploying Person portrait support, apply [`007-person-images.sql`](src/server/content/schema/007-person-images.sql) with the schema owner. It adds an optional image metadata column and reader access, without regenerating or rewriting existing profiles. Deploy Explorer before the Admin starts publishing portraits. The migration was applied online and independently verified on 2026-11-01; existing editorial content was preserved. Existing clients that omit an image preserve the saved portrait on a shared-Person update.

Before deploying Person source contexts, apply [`008-person-source-contexts.sql`](src/server/content/schema/008-person-source-contexts.sql) with the schema owner. It adds two optional writer-only columns for Admin-only Person source contexts and Wikipedia pages, with no backfill and no reader access. Deploy Explorer before the Admin sends them or reads People by Wikidata ID ([Admin People reads](docs/admin-content-api.md)). The migration was applied online on 2026-11-29 and verified: all 2,357 existing People kept their content, with both columns empty, and only the writer role can read them.

Apply [`010-slug-function-search-path.sql`](src/server/content/schema/010-slug-function-search-path.sql) with the schema owner at any time. It fixes the slug trigger function's `search_path`; the function already names the `content` schema for every table, so slug assignment does not change and no content is rewritten.

Person requests from the map include the parent `city` and `poiId` in `/api/people/<personId>` query parameters. The server verifies the Story's Person reference, then uses the same online or local source as that Story. Online Person failures never select a local biography. Shared Person links resolve through `/api/people/by-slug/<slug>`, with `city` and optional `poiId`. A parent constrains the Person to that Story; direct links constrain online People to published linked POIs in the requested city. Local-only People need a still-visible local Story. Online read failures return an error and never select a local biography. The existing ID-based Person API remains available.

The map, each Story and each Person stay in Vercel Runtime Cache until a content API save changes them, so visits don't query the database for cached content. Each server instance keeps a bounded copy and rechecks the shared cache at most every 10 minutes: a page reload or newly opened detail shows an edit within about 10 minutes (the previews CDN can add one), and already-open screens do not update automatically. A save clears only what it changed, then again 30 seconds later in case a read overlapped it; a catalog write clears only the POIs whose visible name, position, Wikidata id or removal changed ([what each save clears](docs/admin-content-api.md#visitor-cache)). Cached content keeps being served during a database outage. Missing identities and empty cities are kept only in instance memory, for 10 minutes.

**To reset the cache, redeploy.** This is required after SQL, migrations, or any write that did not go through that deployment environment's content API: preview and production caches are separate, and a local Explorer cannot clear either. Without `VERCEL_DEPLOYMENT_ID`, as in local development, nothing is shared and instances read the database again after 10 minutes.

Browser API responses use `Cache-Control: no-store`. Database failures never select a local replacement: the map reports unavailable if it cannot establish online publication/removal state, and detail APIs return 503. Missing resources return 404. To limit database egress, large reads ask PostgreSQL for digests of their content and download only the parts missing from instance memory and Vercel Runtime Cache; Admin reads always check the database, and map reads do when the cache has no entry. Map and detail requests can straddle publication updates; the detail remains authoritative.

Deploy through Vercel's GitHub integration with production branch `main`. Branch pushes create previews; `main` updates deploy production. Once this integration is deployed, future complete online saves become visible within about 10 minutes without rebuilding the site. Local-only content still requires a build/deployment. `catalog:build` retains Wikidata identity for merging. URL support requires the additive slug migration described above. No production migration, data deletion or cleanup is run by the app. A deployment rollback restores the earlier visitor read behavior without changing online content.

## Data layout

Versioned Stories, People, POIs, and categories live under `data/`. The build generates a snapshot in `data/public/` for the Rome map. The map merges that snapshot with online publications. Builds use the versioned files and run without database or AI credentials.

Explorer only reads these files. Generation and its diagnostics live in [Mira Admin](https://github.com/Papidev/mira-admin).

| Artifact                           | Location                                                 |
| ---------------------------------- | -------------------------------------------------------- |
| App-ready POIs                     | `data/<city>/pois/pois.geojson`                          |
| POI categories                     | `data/<city>/pois/categories.json`                       |
| Story Content and image candidates | `data/<city>/stories/<poi-id>/story.json`, `images.json` |
| Canonical People                   | `data/people/<person-id>/person.json`                    |

POI IDs are stable and app-owned; external IDs such as `wikidataId` are optional. `geoPlaceId` preserves the original feature identity.

Person records and Main Image Candidate artifacts are validated with Zod when read. Invalid files report their path and validation errors; empty candidate lists and missing image selections remain valid workflow states. Selected images must reference an available candidate, and Person IDs must match their directory names.

New Story Content uses `textFormat: "markdown"`. Write Markdown inside
`introduction.text` and topic `description` strings: blank lines separate
paragraphs, `**important detail**` applies violet semibold text without an underline, and
`*work title*` adds italics. Lists, links, headings, and block quotes are supported;
React owns their styling. The Main Image stays separate; embedded images, HTML,
and JSX are not rendered as Story elements. Generation favors short paragraphs
and selective bold, without a fixed quota.

The first eligible full-name mention of each Related Person in the Story opens
their sheet, using sky blue with an underline. Names must match the saved Related
Person name; unresolved People stay plain text. Existing Markdown links retain
their destinations. Person links take precedence over keyword emphasis.
Selected map markers grow by 40%, with a light outline and stronger shadow,
while retaining their category color.
History uses a vertical timeline in chronological order; undated entries follow
dated events with a hollow point and no date label. Architecture and Art retain
spaced bullet lists. See [Content colors](docs/product/color-palette.md#content-colors)
for the Story section, timeline, and link treatments. Related People uses a white
surface with a sky-blue border. Period and life-date metadata use the soft yellow
brand background, while headings and body text stay neutral.
Section headings include small decorative icons in their accent color: a scroll
for History, a classical building for Architecture, and a palette for Art. Icons
align with the title text baseline.

Typography variants and the choice of A are preserved locally on
`feat/story-typography-prototype-reference` (`7bf851d`). Its development-only
comparison opens at `/rome/castle-of-the-holy-angel?variant=A` (or `B`).

Existing Stories without `textFormat` retain plain-text rendering and their
optional `emphasis` arrays; no saved content is migrated automatically. When
editing a Story to use Markdown, set `textFormat: "markdown"` at the top level
and write emphasis directly as `**bold**` instead of using the legacy arrays.
People descriptions remain plain text. See the
[Story quality references](docs/product/story-quality.md).

## Editorial workflow

Use [Mira Admin](https://github.com/Papidev/mira-admin) to generate, review, and save content through the authenticated [Admin content API](#admin-content-api). The Rome map continues to merge online publications with the build-generated catalog from versioned Stories, People, POIs, and categories.

## Visitor map

The basemap uses Mira's own styles in `public/map-styles/`: `light.json` and `dark.json` are copies of OpenFreeMap's Liberty and Fiord, edited directly (by hand or in [Maputnik](https://maputnik.github.io/editor)). Tiles, icons, and fonts still come from OpenFreeMap, but upstream style changes are not picked up automatically.

Both styles hide the basemap's own place labels so they never clash with curated markers. From zoom 17 they show transport stops in four groups (metro, buses & trams, trains, airports), with metro stations drawn larger and placed first. Visitors show or hide each group from the small metro button in the map's bottom-right corner. Their red "M" icon lives in Mira's own sprite, `public/map-styles/sprites/mira`, rendered from the public-domain [Logo Metropolitane Italia](https://commons.wikimedia.org/wiki/File:Logo_Metropolitane_Italia.svg); the map resolves the sprite's path to an absolute URL when it loads a style. The dark style brightens Fiord's labels, footpaths, and park outlines.

Each parent category has a distinct map marker and matching pin in the filters: Religion yellow, Arts & Culture green, Architecture orange, Memorials violet, Public Spaces rose, Sport blue, Nature lime green, and Other places cyan. Markers and filter pins also share a category symbol from Font Awesome Free, displayed directly on the category color. Selected checkboxes use a dark-blue checkmark and border on white; partial selections use the same pairing for the minus sign. A selected marker darkens while keeping its category color.

Filters and Stories open in panels over the map, with full-width panels on mobile and resizable panels on larger screens. Open filters with the Filters tab or swipe right from the map’s left edge. All available categories start selected. Categories are collapsed under **All categories** until expanded with its arrow; parent categories are ordered alphabetically with Other places last, and subcategories are ordered alphabetically. The selection summary shows All, None, or the number of selected available leaf categories without counting parents twice. Clearing **All categories** also expands the category list. The **All categories** checkbox clears all categories when checked, selects all when unchecked or partially selected, and shows a dash for partial selection. Double-click anywhere on a category row to select only that category; choosing a parent also selects its subcategories. A short hint above the category list explains the shortcut. To show only museums with a keyboard or touch, clear all categories and select Museum. Categories match with OR semantics; no categories selected means no POIs on the map or in the list. See [POI Categories](docs/poi-categories.md#visitor-filtering) for filtering rules and [Entity Discovery](docs/entity-discovery.md) for planned discovery features.

**Search** in the discovery panel searches all published POIs in the current city by name, ignoring case and accents. Suggestions show the name, available address, and city. Select a suggestion with the pointer or keyboard to center the map, highlight its marker, and open its Story. Search includes places excluded by active categories: selecting one temporarily shows only that result alongside the filtered markers, with a notice in its Story. Category selections and the filtered place count stay unchanged. Closing the Story or selecting another place removes the previous exception. An empty search has no suggestions; unmatched names show a no-results message. Search uses the merged online and local POIs already loaded by the page and never queries external places.

The selected POI is stored in the path (`/rome/<slug>`). Opening a different POI adds a browser-history entry; closing its Story, clicking the map, or excluding it through filters returns to `/rome` in a new entry. Other query parameters and the URL fragment are preserved. Refresh and shared links reopen the selected Story; Back/Forward restore selection without reloading the map. If history restores a POI excluded by the current filters, all categories are selected so the restored place is visible. Unknown POIs leave the Story panel closed. Reopening the same POI does not add a duplicate history entry.

Story loading feedback appears only after 200 ms, avoiding a brief loading-message flash for fast responses. Missing-content feedback appears only once the request finishes.

Stories and Person details offer a quiet **Read on Wikipedia** link at the end of the content. It opens the cited English article when available, otherwise the first cited edition. **Other languages** expands a compact row of additional cited editions directly below the link. Every Wikipedia link opens in a new tab. Only acquired, cited article URLs are shown; missing links are omitted rather than guessed.

Story saves retain `wikipediaSources` (article title and URL) in versioned Story Content, independently of local Source text. Person links use the Source metadata already in their versioned records. Visitor reads derive these links from the online publication’s Source metadata, so production does not need local Sources. Older local Stories retain their existing optional metadata for editorial tooling.

Published POI Stories open a centered, light-background image gallery with the map visible behind it when the main image is clicked. Browse with bottom thumbnails, Previous/Next controls, left/right keys, or horizontal swipes; Escape or Close returns to the drawer. All gallery images use Next Image. Gallery views use the saved thumbnail URLs with responsive Next Image sizes; the gallery does not construct alternative source URLs. Loading, available, and unavailable states are explicit. A failed photo offers **Retry**, which repeats the same optimized request only when clicked; there are no automatic direct-source fallbacks or session error caches. **Open original** explicitly opens the full-resolution original in a new tab. Each image retains its attribution and license link. This gallery replaces the former **More images** drawer section. Local-only Stories retain their existing single-image display. The design prototype is preserved on `feat/poi-gallery-design-reference`.

Public homepage, POI preview, Story, and Person images use `next/image` with responsive sizes and reserved layout space. Next.js resizes and caches images and serves WebP to supported browsers. The image optimizer accepts HTTPS Wikimedia Commons images from `thumb.wikimedia.org` and `upload.wikimedia.org`; query strings are allowed for Wikimedia's thumbnail metadata. Preview and Story image-error fallbacks remain available.

Local transfer samples on October 10, 2026: Piazza Navona's 1,492,910-byte source becomes 37,620 bytes at 384 px in WebP; the Cloisters of Bramante's 177,020-byte source becomes 17,202 bytes. These are image-response measurements, not full-page performance benchmarks.

## Tailwind Plus / Catalyst

Licensed Tailwind Plus source is a local reference in gitignored `.tailwind-plus/`, never a production import or committed catalog. Adapt needed components in `src/app/components/ui/` and commit app-owned code with required dependencies/theme/font setup.

## Documentation

Track bugs, improvements, and future ideas in GitHub Issues and the shared [Mira Project](https://github.com/users/Papidev/projects/2). [Mira Explorer](https://github.com/Papidev/mira-explorer) owns the public app, map, and content read/write APIs; [Mira Admin](https://github.com/Papidev/mira-admin) owns the private admin and editorial generation workflows. The Project's Prodotto view covers both repositories; Explorer and Admin show repository-specific work. Backlog status records an idea without scheduling implementation; conditional work retains its revisit conditions in the issue. See [issue tracker conventions](docs/agents/issue-tracker.md) for cross-repository work.

[Product vision](docs/product/vision.md) · [Story quality references](docs/product/story-quality.md) · [Glossary](CONTEXT.md) · [Entity discovery](docs/entity-discovery.md)

## Admin content API

The server exposes Bearer-authenticated v1 catalog, Story and Person writes, admin baseline reads, and private catalog/saved-content reads, independently of the existing visitor catalog. See [configuration, contract and verification](docs/admin-content-api.md). Runtime database credentials stay on the server. Deployment and live writes require the remaining Vercel connection verification documented there.

POI categories have independent baseline and save endpoints, including for unpublished POIs. Apply the additive category-write schema before deploying this server version; see the [category API contract and deployment order](docs/admin-content-api.md#poi-category-persistence-v1-additive-extension) and [private-client handoff](docs/poi-categories-client-handoff.md).

Accepted Wikidata type acquisitions have authenticated single-POI and city reload
endpoints. They persist empty and skipped results independently of categories and
visitor publication. Apply the additive acquisition schema separately before API
and Admin deployment; see the [acquisition API extension](docs/admin-content-api.md#poi-wikidata-acquisitions-v1-additive-extension).

Automatic editorial rule writes on the authenticated content API accept an automatic
origin, classification reason and optional new top-level definitions. The rule writer
checks the captured rules/category/catalog/acquisition digest and preserves manual and
already mapped or ignored decisions. Definitions, rules and derived assignments for
all affected active acquired POIs commit together. This API extension supports Mira
Admin #41; deploy it before the corresponding Admin client. It needs the existing
`004-type-category-rules.sql` prerequisite and no further migration. No production
import or activation is performed by this change.

Category deletion (Admin #36) removes a category and its children, their rule and POI
assignments, while preserving Stories and People. Apply the additive
[`005-deleted-category-names.sql`](src/server/content/schema/005-deleted-category-names.sql)
with separate schema-owner approval before deploying this API version, then update
Admin. This prerequisite also applies to rule reads and writes, which include deleted
names in their snapshot to prevent automatic recreation. See the
[deletion contract](docs/admin-content-api.md#shared-category-deletion-admin-36).
No production deletion or migration is performed by this implementation.
