# AGENTS – Implementation Notes

## Mira GitHub account

For `Papidev/mira-explorer` and `Papidev/mira-admin`, their main checkouts, and every existing or future worktree, always authenticate GitHub operations as `Papidev`.

- For every shell invocation that performs repository or Project operations with `gh`, obtain the stored account token with `papidev_token="$(env -u GH_TOKEN -u GITHUB_TOKEN gh auth token --hostname github.com --user Papidev)" || exit 1`, then require a nonempty token with `[ -n "$papidev_token" ] || exit 1`. Prefix every subsequent repository or Project `gh` command with `GH_TOKEN="$papidev_token"`.
- Before repository or Project operations, verify `GH_TOKEN="$papidev_token" gh api user --jq .login` returns `Papidev`. If the authenticated account differs, switch to `Papidev` with `env -u GH_TOKEN -u GITHUB_TOKEN gh auth switch --hostname github.com --user Papidev`, reload its stored token using the command above, and verify the identity again before proceeding. Use `--repo Papidev/mira-explorer` for commands in this repository that accept it; use `--repo Papidev/mira-admin` for admin repository work.
- Account selection must be explicit per command: the globally active account may change in another session. Use another GitHub tool only when its authenticated identity is verified as `Papidev`.
- Request `gh auth refresh -s project` only after verifying that the credentials actually used belong to `Papidev` and lack the required Project permission. Never print or save token values.

## Product Context

- For product context, read `docs/product/vision.md` before making architecture or UX decisions.

## Agent skills

### Issue tracker

Track work in GitHub Issues and the shared Mira Project.
Read `docs/agents/issue-tracker.md` before issue tracker operations.

### Domain docs

Use the single-context layout.
Domain-Driven Design is the baseline for all development, not only domain exploration: read `docs/agents/domain.md` and `CONTEXT.md` before starting any feature, fix, or refactor.

## Before Starting Work

- Before starting further work on the current branch, check whether its pull request has already been merged. If it has, create a new `feat/` branch from updated `main` before making any changes, even if the current branch still exists locally. Check the PR's merge status rather than Git ancestry, because squash merges do not preserve the branch commits.
- Always work on a branch, never on `main`.
- Before creating a feature branch, fetch `origin/main` and verify that local `main` points to the same commit. If they differ, align `main` before creating the branch.
- If needed, create a branch before coding (example: `git checkout -b feat/<short-name>`).

## Worktree Lifecycle

- When creating a worktree, copy environment files, uncommitted versioned content under `data/`, `.tailwind-plus/`, Catalyst references, and other local libraries/assets. Keep `data/public/` local to each checkout. See [Data layout](README.md#data-layout). Verify the local resources before starting work.
- Development never uses the production database: `next dev` always reads the local PostgreSQL copy in Docker, through the ignored `.env.development.local`, which overrides `.env.local`. Copy that file from the main checkout into every worktree. Mira Admin's `bin/dev-database` starts the copy, refreshes it from production and prints the file's lines for a new Mac.
- After the task is complete and its PR is confirmed merged, stop processes started from that worktree, including child processes. Leave processes from other checkouts running. Keep the worktree in place for automatic cleanup.
- Worktree cleanup does not require separate backups of local resources or generated data. Do not create `.worktree-backups/` or other backup directories inside the repository.

## Tooling & Commands

- Editorial workflows belong in Mira Admin. Keep the authenticated content API in Mira Explorer for private Admin clients.
- The Rome map merges online publications with the build-generated local public catalog by POI ID or Wikidata identity. An online publication replaces the entire matching local POI; confirmed online removals suppress it. Only local-only POIs use local Stories and People. Online failures never select local replacements. The one exception is `next dev` without a configured content database, as in a fresh clone: it shows the local public catalog alone. Keep credentials and removal identities server-side. Online visitor reads are cached until a content API save clears their labels, and are rechecked by each server instance at most every 10 minutes: a write or visitor read that adds data must update those labels (`src/server/content/visitorLabels.ts`) and their PostgreSQL test. Content changed outside the API needs a redeploy. The homepage picks its cover and discoveries from online Visitor Content by slug and hides them when the online read fails; keep snapshot generation out of production request handlers.
- `next/image` never uses Vercel Image Optimization: the free plan's cache-write quota ran out once crawlers indexed every POI and Person page. Wikimedia thumbnails are resized by Wikimedia through `src/utils/wikimediaImageLoader.ts`, which only requests the widths Wikimedia serves; local images use `unoptimized`.
- Use `pnpm` exclusively for dependency management and scripts (do not use npm or yarn).
- When creating `.claude/launch.json` to preview the app, use port 3000 if it is free, otherwise the first free port above it: other checkouts may already run a dev server.
- If dependency installation fails, stop immediately and ask for help. Do not continue with alternative approaches intended to bypass the failed installation.
- `pnpm lint` runs ESLint with the Next `core-web-vitals` rules plus `eslint-config-prettier` to keep formatting conflicts out.
- Select local checks according to [Testing & Verification](#testing--verification), including before commits and PRs.

## Coding Standards & A11y

- Before building or styling UI, read [Building UI](docs/agents/ui.md).
- Keep all user-facing application copy in English until localization support is introduced.
- When a UI module grows into multiple implementation files, place it in a folder named after its public component. Put the public component implementation in `index.tsx` (for example `PoiRowsTable/index.tsx` exports `PoiRowsTable`); use short contextual names for private files and components (for example `Row.tsx` exports `Row`) instead of repeating the public prefix. The index file should own the implementation rather than act as a barrel that only re-exports other files.
- Compose React components from focused child components when distinct UI sections make the parent hard to read. Keep the parent responsible for structure and shared state, and keep each child responsible for its own content and actions; place non-trivial children in separate files.
- Apply lightweight Domain-Driven Design to every change: name modules, types, functions, tests, and issues with `CONTEXT.md` terms (for example POI, Story, Person, Visitor Content), group server code by domain concept under `src/server/`, and keep logic close to the data source. Resist extra indirection unless it delivers clear value. When a change introduces or reshapes a concept, update `CONTEXT.md` in the same PR.
- Keep React components declarative and push imperative map logic into adapters/utilities. Any `maplibre-gl` interaction must guard against double-mounts and clean up markers in `destroy()`.

## Feature Implementation Approach

- When refreshing the homepage map screenshot, follow [Homepage map screenshot](docs/agents/homepage-map-screenshot.md) for the approved composition, Retina capture, compression, and verification. Refresh it when the visitor map, markers, POI preview, or detail drawer change significantly.
- Build every feature in small intermediate steps that can be tested end-to-end.
- Start with the thinnest vertical slice that works, then iterate.
- Before starting dense implementations, first check whether a consolidated, widely used, and up-to-date dependency can solve the problem.
- Prefer adopting proven dependencies over re-inventing the wheel when the tradeoffs are acceptable for this project.
- Keep data flow explicit and local; avoid “smart” indirection unless it clearly reduces complexity.
- After each step, select verification according to [Testing & Verification](#testing--verification).
- When a feature is stable enough (behavior/API unlikely to change soon), update documentation accordingly: `README.md` for user/developer usage and `AGENTS.md` for implementation guidance/process updates.

Update `AGENTS.md` only with important stuff that cannot be clearly/quickly derived from an exploration of the codebase.

## Testing & Verification

- Run tests, TypeScript checks, lint, formatting, and builds only when the changed behavior or files justify them, or the user explicitly requests them. Opening a PR or committing does not by itself justify any check.
- Add or update tests when new or changed behavior warrants coverage, without requiring a separate user request. Cover meaningful outcomes rather than mirroring implementation details or testing trivial edits.
- Before running a check, briefly state which concrete risk in the change it verifies. Choose the smallest relevant check; broaden or repeat only after new changes, failures, or unresolved concerns.
- For documentation or agent-instruction-only edits, inspect the diff; skip application tests, TypeScript checks, lint, and builds. For scripts or CI changes, verify the affected script or workflow rather than automatically rebuilding the application.
- `pnpm lint` is not a TypeScript check. Select a type check for type-related risk and a build for bundling or production behavior risk; run both only when both are relevant.
- There is no automated map test harness yet; add colocated `*.test.tsx` files when introducing logic-heavy components.
- Avoid stubs and mocks unless strictly necessary. Simulate network calls with MSW. Fake only what the test environment lacks (for example MapLibre rendering or `matchMedia` in jsdom), and never assert on calls into a faked collaborator when a visible outcome or documented manual QA can cover the behavior.
- Keep tests user-centric: verify visible behavior, interactions, and outcomes rather than implementation details.
- Prefer accessible queries (for example `getByRole`, `getByLabelText`) and avoid brittle selectors.
- Report which checks ran and any relevant checks skipped in the PR description. CI checks that the built app starts and responds on the PR. Browser smoke checks require an explicit request.
- Document any manual QA (e.g., “verified zoom-to markers on Chrome + Safari”) in PR descriptions until automated coverage exists.

## Commits & PR Hygiene

- Before opening any PR, commit and include all uncommitted Stories, People, and POI metadata present in its branch checkout, including modified tracked files and untracked files that are not ignored by Git. Verify that none remains only local, so merging the branch preserves its content. Respect `.gitignore`; never force-add ignored files. Apply this rule in every checkout, including worktrees, without separate backups.
- Before opening application PRs, follow [Application versions](README.md#application-versions): prepare an English Changeset, consume it into exactly one version increment and changelog entry relative to current `main`, and regenerate after alignment if another release merged. Internal documentation, GitHub Actions workflows (including action dependency updates), and the other CI/release automation files allowed by `scripts/check-release.mjs` are exempt; changes limited to dependency sections in `package.json` and the pnpm lockfile are also exempt. Other manifest changes and application changes accompanying dependency updates still require a release. Dependabot uses normal pull request CI without generated release commits.

- Track bugs, improvements, and future ideas in GitHub Issues and the shared Mira Project. Search existing issues before creating one; retain unresolved decisions and revisit conditions in the issue body. Markdown documents explain product and architecture decisions.
- Whenever creating an issue, add it to the [Mira GitHub Project](https://github.com/users/Papidev/projects/2) shared by both repositories, assign Status and Area, and verify the placement before reporting completion. Default to Backlog. If Project access is unavailable, report the missing placement explicitly.
- Every new issue, including bugs and backlog ideas, must have an assigned milestone. Review existing milestones and assign the best matching one when creating the issue; verify the assignment before reporting completion. If none fits, agree a new milestone with the product owner before creating the issue. Backlog status or a milestone proposed only in the body does not satisfy this requirement. Report the assigned milestone and its rationale.
- Use short, imperative commit subjects ("Add Alexandria map data"). Keep formatting-only commits separate from feature work so reviewers can skim diffs quickly.
- For push/publish requests, use the repo-local `push-branch` skill to decide whether a generic local branch should be renamed before creating the remote branch.
- For pull request creation, use the repo-local `pr-generation` skill for title, body, review state, and assignment conventions.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
