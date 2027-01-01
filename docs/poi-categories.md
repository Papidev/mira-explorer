# POI Categories

Mira Admin manages shared categories and type rules. Explorer provides the authenticated [category and type rule API](admin-content-api.md) and applies saved categories in the visitor map. Per-POI exceptions (#61) remain planned.

## Domain and hierarchy

POI Types are Wikidata source classifications; Categories are an editable app-owned vocabulary shared across cities, separate from Story Content. Membership may reflect current or historical nature/function and does not promise current use, opening hours, or access. A Story/category difference may reflect a change of use.

Category names are singular where applicable; visitor labels may be plural. The initial vocabulary includes Religion, Arts & Culture, Architecture, Public Spaces, Memorials, Other places, Cathedral, Basilica, Church, Museum, Castle, Mausoleum, Aqueduct, Amphitheatre, Arch, Square, and Archaeological Site.

The hierarchy has two levels. Each child has one top-level parent; categories with children cannot be nested. Religion contains Cathedral, Basilica, Church, Abbey, and Baptistery. Arts & Culture contains Museum, Library, Archive, and Academy. Architecture contains Castle, Palace, Villa, Fort, Tower, Arch, Amphitheatre, and Aqueduct. Public Spaces contains Square, Street, Fountain, Garden, and Park. Memorials contains Cemetery, Grave, Mausoleum, and Monument. Archaeological Site contains Temple, Catacombs, Houses, Forums, Mithraea, and Baths; sites that fit none keep only the parent. Other places contains categories without a clearer group, including Guild and Lost sculpture. The Religion parent retains its original ID `Churches & cathedrals`. This hierarchy is independent of Wikidata's.

In Manage categories, drag a child or top-level leaf onto a parent, or onto Top level to detach it. Moving preserves IDs and selected children, updates shared rules to the new parent, and removes the old parent assignment when none of its children remain assigned. Renaming preserves IDs and assignments; AI-created categories start at the top level.

Deleting a parent deletes its children and removes all deleted assignments from shared rules and POIs. Rules left empty become manually cleared Unmapped. Deleted names and original IDs are retained to prevent AI recreation.

## Type mapping

Use direct non-deprecated Wikidata P31 types with their IDs and labels; do not traverse P279. A type may map to several categories; a POI receives their deduplicated union.

- An absent rule is **Unmapped**; an explicit empty category list is **Ignored**.
- Missing or unknown types preserve the POI. Mapping gaps do not make otherwise complete Story Content incomplete.
- Assigning a child includes its parent without its siblings; assigning a parent alone assigns no children.
- Adding a child to a parent never changes the POIs that have only the parent.
- Clearing a parent clears its children. Clearing one child preserves siblings and removes the parent only when no children remain.
- Explicit parent assignments preserve the selected religious children; the name refinement below applies to legacy leaf-only rules.

Civil basilica `Q2887138` maps to Forums and assigns neither Basilica nor Church. The Constantinian basilica ruins and present Sant'Agnese fuori le mura church remain distinct POIs. Classification must not rewrite source identity or merge places.

## Automatic classification

Generate/Refresh types classify newly acquired unmapped types using the selected admin AI; **Classify unmapped types** handles existing gaps. Inputs include type IDs/labels, affected-place examples, the current catalog, and deleted names.

Reuse categories first, create concise singular English categories when needed, ignore broad/administrative types, and leave uncertainty unmapped. Validate output before saving; automatic rules retain their origin and short explanation.

Preserve seeded rules, ignored types, and manual corrections. Manually cleared types are not automatically retried; recheck current rules after the AI response so concurrent manual edits win. Classification failure preserves acquired types; retry from Type mappings.

## Visitor filtering

The discovery sidebar is collapsible on mobile. Filters start on All places, showing all published POIs including uncategorized ones. What is highlighted is always what shows. Hide zero-count categories; counts use the full visitor-ready catalog.

| Action                      | Effect                                               |
| --------------------------- | ---------------------------------------------------- |
| Choose a parent             | Show all its POIs, and offer its children.           |
| Choose a child              | Narrow its parent to the chosen children.            |
| Choose "All" in a parent    | Show the whole parent again; keep the other choices. |
| Clear a parent's last child | Show the whole parent again.                         |
| Choose several categories   | Match any chosen category (OR).                      |
| Clear every category        | Return to All places.                                |
| Exclude the open POI        | Close its detail and clear selection.                |

Archaeological Site also lists "Other", last: the sites in none of its subcategories, so they can be chosen too. It exists only in the filter and only when the group has subcategories; it is never assigned to a POI.

Chosen categories exclude uncategorized POIs. Religion child scopes are disjoint. For legacy mapped religious types, catalog naming determines the scope:

- Basilica in the name selects Basilica, even for a cathedral.
- Cathedral requires Cathedral or Cattedrale, case-insensitive.
- Otherwise use Church; these rules never classify civil basilicas.

After naming refinement, configured precedence is Cathedral over Basilica/Church, then Basilica over Church. Source types stay unchanged; child counts sum to the parent, and counts/detail retention use the same rules.

The name-search visibility exception is described in [Entity Discovery](entity-discovery.md#agreed-discovery-and-search-filter-behavior).

## Map colors

Each parent has a distinct marker color: Religion yellow, Arts & Culture green, Architecture orange, Memorials violet, Public Spaces magenta, Sport blue, Nature lime green, Archaeological Site brown, and Other places cyan. The visitor filters keep neutral group backgrounds and blue selection checkboxes; the pin to the right of each parent checkbox matches its map-marker color. When a POI belongs to multiple groups, its marker uses the first matching selected group in that order, or the first matching group when no selected group applies. Markers and filter pins share a solid Font Awesome Free symbol directly on the category color: a church for Religion, a palette for Arts & Culture, a building for Architecture, a monument for Memorials, a tree for Public Spaces, a trophy for Sport, a leaf for Nature, a trowel for Archaeological Site, and a compass for Other places. The SVGs come from Font Awesome Free 6.7.2 (https://github.com/FortAwesome/Font-Awesome); their fills are adapted for marker contrast. Static SVGs and their CC BY 4.0 license are in `public/icons/categories/`. Selected markers grow and keep their category color. Category membership, including historical religious use, determines the color; it does not imply current worship or access.

## Curator workflow

Use the Categories workspace in [Mira Admin](https://github.com/Papidev/mira-admin) to edit shared type rules and category definitions. Saving an online rule recalculates affected POI categories without regenerating Stories. New visitor requests see the result within about 10 minutes.

## Planned per-POI exceptions

#61 allows additions/exclusions when a global rule does not fit a specific POI, including those without Wikidata types. Manual additions require no explanation or Source.

Final categories are `(mapped union + additions) - exclusions`; exclusions win. Exceptions survive refreshes, mapping changes, and regeneration until removed, restoring shared mapping behavior. Continue reporting unmapped types even when manual categories suffice for filtering.

Use exceptions for source types describing an encompassing complex rather than the specific place, without altering generally correct shared rules.

## Example content files

| Artifact                        | Location                           |
| ------------------------------- | ---------------------------------- |
| Shared category definitions     | `data/poi-category-catalog.json`   |
| Persisted categories by POI ID  | `data/<city>/pois/categories.json` |
| Defaults and `supersedes` rules | `src/types/PoiCategory/`           |

Definitions contain stable `id`, singular `name`, optional visitor `label`, top-level `parent`, and `supersedes`. Online definitions have no `supersedes`: Explorer adds it from `src/types/PoiCategory/`. Shared configuration drives grouping, counts, and filtering without Basilica-specific browser logic.

Saved example categories are frozen: Explorer no longer derives them from POI Types. Online categories are recalculated from the shared POI Type Mappings in Postgres. `pnpm catalog:build` combines the saved categories, category definitions, and POI catalog. The browser filters the published values.

See #38, the [glossary](../CONTEXT.md), and GitHub issue #104 for category/Story consistency review.
