# Mira Explorer

Next.js 16 + React 19 visit companion for history, art, and culture. The map helps visitors choose a place; its Story explains why it matters.

**[www.explorewithmira.app](https://www.explorewithmira.app/)** — an interactive map of Rome: pick a place, read its short Story, meet the people behind it, and follow links to Wikipedia to go deeper.

![Mira's Rome map with a place preview and its Story open](public/rome-map-showcase-v0-33-temple-of-hadrian.webp)

**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS, MapLibre GL with OpenFreeMap tiles, PostgreSQL (Supabase), Vercel. Content is written and reviewed in Mira Admin, a private repository; shared API schemas live in [mira-shared](https://github.com/Papidev/mira-shared).

Design rules for logos, typography, and colors live in [Brand assets](docs/brand.md).

## Getting Started

You need Node.js 26 and pnpm 10. Use **pnpm only**.

```bash
git clone https://github.com/Papidev/mira-explorer.git
cd mira-explorer
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables are needed to install, start, or build the app. Without the content database, `pnpm dev` shows the 180 example places in `data/`, with their Stories and People, and the homepage hides its cover, discoveries, and totals. A production build (`pnpm start`) always needs the database for places. See [What this repository leaves out](#what-this-repository-leaves-out).

Installation activates Husky: staged files are formatted with Prettier and staged JS/TS checked/fixed with ESLint. Select checks according to [Testing & Verification](AGENTS.md#testing--verification).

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

## What this repository leaves out

The app's source and the versioned content under `data/` are public. These parts are not:

| Not included       | What it means for a clone                                                                                                                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content database   | Holds the online publications. There is no public copy, so `pnpm dev` shows only the example places in `data/`. A production build reports places as unavailable, because it must know which ones were replaced or removed online.                  |
| Mira Admin         | The private `Papidev/mira-admin` repository, where content is generated, reviewed, and saved. It also manages the local database copy. Links to it, and to the shared Mira Project board, return 404 without access. Explorer never needs its code. |
| Tailwind Plus      | Paid source, kept in the gitignored `.tailwind-plus/` as a design reference. The app never imports it, so nothing breaks without it. See [Tailwind Plus / Catalyst](#tailwind-plus--catalyst).                                                      |
| Environment files  | `.env*` files hold credentials and are never committed. See [server configuration](docs/admin-content-api.md#server-configuration) for the variables.                                                                                               |
| Generated snapshot | `data/public/` is rebuilt by `pnpm dev` and `pnpm build`.                                                                                                                                                                                           |

## Publication and deployment

CI skips application checks when every changed file is under `docs/` or is
`README.md` or `AGENTS.md`; formatting is still checked with Prettier. The
required `ci` check still runs. Other changes and manually dispatched runs use the full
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

Configure `CONTENT_DATABASE_URL` and `CONTENT_DATABASE_CA` in the Next.js environment: on Vercel for production, and locally in the ignored `.env.development.local`, pointing at the local copy of the database in Docker that Mira Admin's `bin/dev-database` manages. Development never uses the production database. See [server configuration](docs/admin-content-api.md#server-configuration). Visitors never receive database credentials or the admin Bearer token. The admin write API also requires `CONTENT_API_TOKEN`; visitor reads do not use it.

The map loads online preview fields (name, coordinates, categories, introduction and selected image) and merges them with eligible local POIs and category definitions. An online empty gallery stays empty and shows an image placeholder; local images are never used to fill it. Opening a Story uses `/api/pois/<city>/<poiId>/dialog-content`. A local slug that matches an online publication resolves to that online UUID. Otherwise it opens the local Story. A missing or failed online detail never falls back to that POI's local Story.

Visitor links use `/rome/colosseum`, `/rome?person=vespasian`, or `/rome/colosseum?person=vespasian`. Opening a Person from a POI keeps that POI in the URL; Back to the place or closing the Person removes only `person`. Browser Back/Forward restores both selections. Legacy `?poi=` and `?poiId=` links, POI IDs in the path, and local-catalog aliases permanently redirect to the canonical path; unknown places redirect to `/rome`. While online content is unavailable, links are left as they are. Other query parameters and the hash are preserved.

Each Person also has an indexable page at `/people/<slug>`, outside any city, listing their visible places by city. The sitemap lists these pages, Story mentions link to them, and `/rome?person=` links declare them canonical.

Online POI slugs are unique per city; Person slugs are global. Slugs are assigned once from the English Wikipedia title (Italian/title-name fallback) for POIs and the saved profile name for People. Accents and punctuation are normalized; homonyms receive numeric suffixes. Renames, regeneration and catalog removal do not release or change assigned slugs. Local-only catalog IDs already provide stable readable slugs.

Schema changes live in [`src/server/content/schema/`](src/server/content/schema/). The application never runs them: the schema owner applies each file once, before deploying the code that needs it.

Person requests from the map include the parent `city` and `poiId` in `/api/people/<personId>` query parameters. The server verifies the Story's Person reference, then uses the same online or local source as that Story. Online Person failures never select a local biography. Shared Person links resolve through `/api/people/by-slug/<slug>`, with `city` and optional `poiId`. A parent constrains the Person to that Story; direct links constrain online People to published linked POIs in the requested city. Local-only People need a still-visible local Story. Online read failures return an error and never select a local biography. The existing ID-based Person API remains available.

The map, each Story and each Person stay in Vercel Runtime Cache until a content API save changes them, so visits don't query the database for cached content. Each server instance keeps a bounded copy and rechecks the shared cache at most every 10 minutes: a page reload or newly opened detail shows an edit within about 10 minutes (the previews CDN can add one), and already-open screens do not update automatically. A save clears only what it changed, then again 30 seconds later in case a read overlapped it; a catalog write clears only the POIs whose visible name, position, Wikidata id or removal changed ([what each save clears](docs/admin-content-api.md#visitor-cache)). Cached content keeps being served during a database outage. Missing identities and empty cities are kept only in instance memory, for 10 minutes.

**To reset the cache, redeploy.** This is required after SQL, migrations, or any write that did not go through that deployment environment's content API: preview and production caches are separate, and a local Explorer cannot clear either. Without `VERCEL_DEPLOYMENT_ID`, as in local development, nothing is shared and instances read the database again after 10 minutes.

Browser API responses use `Cache-Control: no-store`. Failures of a configured database never select a local replacement: the map reports unavailable if it cannot establish online publication/removal state, and detail APIs return 503. Missing resources return 404. To limit database egress, large reads ask PostgreSQL for digests of their content and download only the parts missing from instance memory and Vercel Runtime Cache; Admin reads always check the database, and map reads do when the cache has no entry. Map and detail requests can straddle publication updates; the detail remains authoritative.

Deploy through Vercel's GitHub integration with production branch `main`. Branch pushes create previews; `main` updates deploy production. Previews read published content through the read-only visitor login: Vercel gives them only `CONTENT_DATABASE_READER_URL` and `CONTENT_DATABASE_CA`, never the writer login or `CONTENT_API_TOKEN`, so their content API answers 503. Online saves become visible within about 10 minutes without rebuilding; local-only content needs a new deployment. The app never runs migrations, deletions or cleanups. A deployment rollback restores the earlier visitor read behavior without changing online content.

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
Selected map markers grow by 60%, with a light outline and stronger shadow,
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

Each parent category has a distinct map marker and matching pin in the filters: Religion yellow, Arts & Culture green, Architecture orange, Memorials violet, Public Spaces magenta, Sport blue, Nature lime green, Archaeological Site brown, and Other places cyan. Markers and filter pins also share a category symbol from Font Awesome Free, displayed directly on the category color. Selected checkboxes use a dark-blue checkmark and border on white; partial selections use the same pairing for the minus sign. A selected marker keeps its category color.

Filters and Stories open in panels over the map, with full-width panels on mobile and resizable panels on larger screens. Open filters with the Filters tab or swipe right from the map’s left edge. All available categories start selected. Categories are collapsed under **All categories** until expanded with its arrow; parent categories are ordered alphabetically with Other places last, and subcategories are ordered alphabetically. The selection summary shows All, None, or the number of selected available leaf categories without counting parents twice. Clearing **All categories** also expands the category list. The **All categories** checkbox clears all categories when checked, selects all when unchecked or partially selected, and shows a dash for partial selection. Double-click anywhere on a category row to select only that category; choosing a parent also selects its subcategories. A short hint above the category list explains the shortcut. To show only museums with a keyboard or touch, clear all categories and select Museum. Categories match with OR semantics; no categories selected means no POIs on the map or in the list. See [POI Categories](docs/poi-categories.md#visitor-filtering) for filtering rules and [Entity Discovery](docs/entity-discovery.md) for planned discovery features.

**Search** in the discovery panel searches all published POIs in the current city by name, ignoring case and accents. Suggestions show the name, available address, and city. Select a suggestion with the pointer or keyboard to center the map, highlight its marker, and open its Story. Search includes places excluded by active categories: selecting one temporarily shows only that result alongside the filtered markers, with a notice in its Story. Category selections and the filtered place count stay unchanged. Closing the Story or selecting another place removes the previous exception. An empty search has no suggestions; unmatched names show a no-results message. Search uses the merged online and local POIs already loaded by the page and never queries external places.

The selected POI is stored in the path (`/rome/<slug>`). Opening a different POI adds a browser-history entry; closing its Story, clicking the map, or excluding it through filters returns to `/rome` in a new entry. Other query parameters and the URL fragment are preserved. Refresh and shared links reopen the selected Story; Back/Forward restore selection without reloading the map. If history restores a POI excluded by the current filters, all categories are selected so the restored place is visible. Unknown POIs leave the Story panel closed. Reopening the same POI does not add a duplicate history entry.

Story loading feedback appears only after 200 ms, avoiding a brief loading-message flash for fast responses. Missing-content feedback appears only once the request finishes.

Stories and Person details offer a quiet **Read on Wikipedia** link at the end of the content. It opens the cited English article when available, otherwise the first cited edition. **Other languages** expands a compact row of additional cited editions directly below the link. Every Wikipedia link opens in a new tab. Only acquired, cited article URLs are shown; missing links are omitted rather than guessed.

Story saves retain `wikipediaSources` (article title and URL) in versioned Story Content, independently of local Source text. Person links use the Source metadata already in their versioned records. Visitor reads derive these links from the online publication’s Source metadata, so production does not need local Sources. Older local Stories retain their existing optional metadata for editorial tooling.

Published POI Stories open a centered, light-background image gallery with the map visible behind it when the main image is clicked. Browse with bottom thumbnails, Previous/Next controls, left/right keys, or horizontal swipes; Escape or Close returns to the drawer. All gallery images use Next Image. Gallery views use the saved thumbnail URLs with responsive Next Image sizes; the gallery does not construct alternative source URLs. Loading, available, and unavailable states are explicit. A failed photo offers **Retry**, which repeats the same request only when clicked; there are no automatic direct-source fallbacks or session error caches. **Open original** explicitly opens the full-resolution original in a new tab. Each image retains its attribution and license link. Local-only Stories retain their existing single-image display.

Public homepage, POI preview, Story, and Person images use `next/image` with responsive sizes and reserved layout space. Vercel Image Optimization is off: Wikimedia resizes its own thumbnails, and `src/utils/wikimediaImageLoader.ts` requests only the widths Wikimedia serves, up to the saved thumbnail's width. Other images are served as they are. Preview and Story image-error fallbacks remain available.

## Tailwind Plus / Catalyst

Licensed Tailwind Plus source is a local reference in gitignored `.tailwind-plus/`, never a production import or committed catalog. Adapt needed components in `src/app/components/ui/` and commit app-owned code with required dependencies/theme/font setup.

## Documentation

Track bugs, improvements, and future ideas in GitHub Issues and the shared [Mira Project](https://github.com/users/Papidev/projects/2). [Mira Explorer](https://github.com/Papidev/mira-explorer) owns the public app, map, and content read/write APIs; [Mira Admin](https://github.com/Papidev/mira-admin) owns the private admin and editorial generation workflows. The Project's Prodotto view covers both repositories; Explorer and Admin show repository-specific work. Backlog status records an idea without scheduling implementation; conditional work retains its revisit conditions in the issue. See [issue tracker conventions](docs/agents/issue-tracker.md) for cross-repository work.

[Product vision](docs/product/vision.md) · [Story quality references](docs/product/story-quality.md) · [Glossary](CONTEXT.md) · [Entity discovery](docs/entity-discovery.md)

## Admin content API

The server exposes Bearer-authenticated v1 catalog, category, Wikidata acquisition, type rule, Story and Person writes, plus private reads for the Admin. Runtime database credentials stay on the server. See [configuration, contract and verification](docs/admin-content-api.md).
