# mira-explorer

## 0.36.0

### Minor Changes

- Link the first mention of another place in a Story to that place on the map, even when the chosen categories hide it.

## 0.35.1

### Patch Changes

- On phones, keep the place name in view when a place opens on the map, and keep Art, History and Culture on one centered line on the homepage.

## 0.35.0

### Minor Changes

- Count People opened on the map in Web Analytics, as views of their own page.

## 0.34.2

### Patch Changes

- Prepare the map's places once until the content changes, instead of on every visit, to use less server time.

## 0.34.1

### Patch Changes

- Shorten the homepage section about Mira's name and the reasons to explore, and simplify the intro of the map filters.

## 0.34.0

### Minor Changes

- Choose what to see on the map from a grid of category tiles. Filters start on All places, and what is highlighted is always what the map shows.

## 0.33.12

### Patch Changes

- Remove a test setting that Vitest 5 no longer needs. Nothing changes for visitors.

## 0.33.11

### Patch Changes

- Keep the screen-size tests working with jsdom 31. Nothing changes for visitors.

## 0.33.10

### Patch Changes

- Label the example places on the Rome map when running without a database.

## 0.33.9

### Patch Changes

- Open place pages faster: each page now carries only its own place, and the other places on the map load right after it. If they cannot be loaded, the open place stays readable and a Retry button appears.

## 0.33.8

### Patch Changes

- Open the People of every example place when running without a database.

## 0.33.7

### Patch Changes

- The Rome map, place pages and People pages now show only content published online. Old links that used a place's former address open the map instead of the place.

## 0.33.6

### Patch Changes

- Typing in the Rome map search no longer lags: it now shows only the 10 best matches.

## 0.33.5

### Patch Changes

- People who run the project from a fresh clone, without the content database, now see its example places on the Rome map.

## 0.33.4

### Patch Changes

- The "In progress" notice now links to the project on GitHub and credits its author, Papidev.
- The Rome map header now shows a GitHub link, and its tagline lines up with the city name.

## 0.33.3

### Patch Changes

- On tablets and larger screens, the Mira logo now leads the Rome map page from a bar at the top left, so the way back to the homepage is easier to find.

## 0.33.2

### Patch Changes

- The Rome map looks less crowded: count bubbles now gather places from a slightly wider area.

## 0.33.1

### Patch Changes

- The published icon credits list only sources and licenses, without internal drawing guidelines.

## 0.33.0

### Minor Changes

- Archaeological sites can be filtered by subcategory, with an "Other" entry for the sites in none of them.

## 0.32.7

### Patch Changes

- Top-level categories without subcategories, such as archaeological sites, now look like the other groups in the map filters.

## 0.32.6

### Patch Changes

- Public spaces have a magenta marker on the map, easier to tell apart from the orange one for architecture.

## 0.32.5

### Patch Changes

- Categories moved to the top level in the online catalog now appear there in the map filters instead of staying under their old group.

## 0.32.4

### Patch Changes

- Archaeological sites have their own brown trowel marker on the map instead of sharing the one for other places.

## 0.32.3

### Patch Changes

- Place search finds a place from its words in any order and tolerates small typos, so "fontana artisti" or "fontna artisti" finds "Fontana degli Artisti".

## 0.32.2

### Patch Changes

- Link the GitHub repository and its author in the homepage footer.

## 0.32.1

### Patch Changes

- Fix images that stopped loading once the image optimization quota ran out: Wikimedia photos are now resized by Wikimedia itself.

## 0.32.0

### Minor Changes

- Give each Person their own page at /people/<slug>, so search engines can find People and the places connected to them.

## 0.31.3

### Patch Changes

- Visitor reads can use a separate read-only database login.

## 0.31.2

### Patch Changes

- Add a schema file that pins the slug trigger function's search path; slug assignment is unchanged.

## 0.31.1

### Patch Changes

- Restructure the content API, POI links and the Category Filter's handling of the open place, with no visible change for visitors.

## 0.31.0

### Minor Changes

- Store each Related Person's Wikipedia link IDs with the Story for the Admin, kept out of visitor reads.

## 0.30.0

### Minor Changes

- Let the Admin read saved People by Wikidata ID and store each Person's source contexts and Wikipedia pages, kept out of visitor reads.

## 0.29.11

### Patch Changes

- Make the open place or person the page's main heading, so each Rome place page has one heading with its name; Rome stays the main heading of the city map.

## 0.29.10

### Patch Changes

- Remove three local Rome places that duplicated online publications (Veii, Forte Antenne and Mausoleo di Sant'Urbano martire), and the unused Geo Place input file.

## 0.29.9

### Patch Changes

- Remove Forte Appia Antica from the Rome map: it is an active military base closed to visitors.

## 0.29.8

### Patch Changes

- Open a shared place link even when two places on the Rome map share its slug, preferring the online publication.

## 0.29.7

### Patch Changes

- Show the homepage's cover and discoveries from online content, with their current names, images and links.

## 0.29.6

### Patch Changes

- Give each place on the Rome map its own address, `/rome/<slug>`. Older `?poi=` and `?poiId=` links, place IDs and renamed slugs redirect permanently to it, unknown places redirect to the map, and the browser tab shows the open place's name.

## 0.29.5

### Patch Changes

- Use the domain glossary's POI and Person names in the visitor map code and content API errors, drop the unused POI `funFacts` field, and read saved People with the renamed `adminSavedPersonSchema` from `@mira/shared`.

## 0.29.4

### Patch Changes

- Describe each shared place to search engines with structured data: its name, Story excerpt, location, image, link and Wikidata identity.

## 0.29.3

### Patch Changes

- Open place Stories and People through the same Visitor Content module as the Rome map, so a place hidden on the map can never be opened as a Story or reached from one of its People.

## 0.29.2

### Patch Changes

- Build the Rome map, its counts, shared place links and the sitemap from one Visitor Content module, so the online and local places a visitor reaches are merged by a single rule.

## 0.29.1

### Patch Changes

- Include the full Story in the page when a place link is opened, so search engines can read it without waiting for the map.

## 0.29.0

### Minor Changes

- Show the place's name, Story excerpt and image when a Mira link is shared, and help search engines find every place on the Rome map through a sitemap, robots rules and canonical links on www.explorewithmira.app.

## 0.28.9

### Patch Changes

- Clear only the cached places a catalog refresh changed, so an unchanged refresh or a single removal no longer makes every visit read the database again.

## 0.28.8

### Patch Changes

- Keep visitor content cached until a save changes it, so visits no longer query the database for unchanged content, and open People by their address much faster.

## 0.28.7

### Patch Changes

- Download only changed content from the database, so the Rome map and content API stay within the free hosting allowance and load faster.

## 0.28.6

### Patch Changes

- Run server functions in Dublin, next to the content database, so catalog writes finish before the Admin times out and uncached reads are faster.

## 0.28.5

### Patch Changes

- Validate content API requests with the schemas shared with Mira Admin through `@mira/shared`, including the Admin's clearer validation messages and Person name cleanup.

## 0.28.4

### Patch Changes

- Run on Node.js 26.

## 0.28.3

### Patch Changes

- Refresh the homepage map screenshot with the current Rome catalog and a Sant'Andrea al Quirinale preview.

## 0.28.2

### Patch Changes

- Soften the light theme background with a faint warm tint and lower the homepage hero photo on wide screens.

## 0.28.1

### Patch Changes

- Make the dark Rome map easier to read: parks are a muted teal and buildings stand out as darker blocks. Dark-theme panels use blue-slate instead of black, and the homepage fades smoothly into its closing call to action.

## 0.28.0

### Minor Changes

- Show public transport on the Rome map from close zoom, with metro stations marked by the red "M" and placed above other stops, and let visitors show or hide metro, buses & trams, trains and airports from a small button in the map's corner. The base map no longer shows its own museum and church labels, which clashed with Mira's markers.

## 0.27.13

### Patch Changes

- Give the Rome map more room on phones with a slimmer header and search bar.

## 0.27.12

### Patch Changes

- Fit the homepage hero on phone screens: a smaller logo and title, an icon-only work-in-progress tag so the theme switch stays visible, a taller photo that keeps its arch, and an Explore Rome button that stays on the first screen without its icons overlapping.

## 0.27.11

### Patch Changes

- Stop downloading hover previews on touch phones, so the Rome map and place details load sooner on slow connections.

## 0.27.10

### Patch Changes

- Center opened places in the visible part of the map with MapLibre's own camera anchoring instead of a hand-made offset, with no visible change.

## 0.27.9

### Patch Changes

- Let the Rome map request place marker images when it first needs them, instead of adding them all again after every map style change, with no visible change to the markers.

## 0.27.8

### Patch Changes

- Load a smaller heading font so the Rome map starts sooner on slow connections.

## 0.27.7

### Patch Changes

- Upgrade the map library to MapLibre GL JS 6, keeping the Rome map on the maintained release line and fixing a critical security advisory in how it cleans map credits, with no visible change to the map.

## 0.27.6

### Patch Changes

- Load place preview text and images after the Rome map is drawn instead of inside the page, so the map page downloads about three quarters less data before it can start.

## 0.27.5

### Patch Changes

- Keep the loading spinner over the Rome map until the street map and places are drawn, so the map area is never left empty without a loading indicator.

## 0.27.4

### Patch Changes

- Remove a place that isn't on the map from Rome map links, so the URL stays clean when a link names an unknown place.

## 0.27.3

### Patch Changes

- Return private Admin Story reads without embedded Person profiles; clients read People separately.

## 0.27.2

### Patch Changes

- Move keyboard focus to the heading when a place or a Person opens in the details panel, and return to the Story where the visitor left it after going back from a Person.

## 0.27.1

### Patch Changes

- Keep the map usable when a place opens: the Story panel takes at most 45% of the screen width, the filters step aside while an open place would leave the map less than 40% of the width, and on short screens such as a phone held sideways the main image is capped so the place name stays in view.

## 0.27.0

### Minor Changes

- Add a private Admin read for Person profiles by id, and let the private Admin Story read omit embedded profiles. Both read only the requested rows, so a page of 25 Stories and their 100 People takes milliseconds instead of seconds.

## 0.26.8

### Patch Changes

- Show the theme switch on the Rome map at phone width: the Mira bird moves to the left edge of the header, facing Rome, and the switch takes the right edge.

## 0.26.7

### Patch Changes

- Make map filters and Story links easier to tap on phones: filter checkboxes and rows get 44 px touch targets, and the double-click hint is hidden on touch screens.

## 0.26.6

### Patch Changes

- Make footpaths and park outlines visible on the dark Rome map.

## 0.26.5

### Patch Changes

- Make the Story and Person panel close button a round floating button, so text scrolling under it no longer looks cut off.

## 0.26.4

### Patch Changes

- Remove the legacy local Story, Person and Wikipedia generation code and its shared local data directory. Explorer keeps reading the saved local Stories, People and images, so the built catalog is unchanged.

## 0.26.3

### Patch Changes

- Remove the legacy local POI Category derivation and the `categories:rebuild` script. Local-only places keep their saved categories; online categories are still recalculated from the shared type rules.

## 0.26.2

### Patch Changes

- Show map preview images immediately on hover by preloading the images of visible places once the map settles, and keep optimized images cached for 31 days.

## 0.26.1

### Patch Changes

- Calm the Rome map's opening view: count bubbles now group only three or more nearby places, cover a smaller area, separate one zoom level sooner, and use the app's atlas blue (near-white on the dark map).

## 0.26.0

### Minor Changes

- Group nearby places on the Rome map into count bubbles when zoomed out; clicking a bubble zooms in until its places separate. The selected place always stays visible as its own marker.

## 0.25.14

### Patch Changes

- 62d9581: Keep the Rome map's category filter rules in one place. No visible change.

## 0.25.13

### Patch Changes

- Show each place's stored catalog name everywhere, and keep its Wikidata types after a rename.

## 0.25.12

### Patch Changes

- 91d5018: Draw the Rome map's places on the map itself instead of as separate page elements, so panning and zooming stay smooth on phones. Keyboard and screen reader users reach every place through the places list and search.

## 0.25.11

### Patch Changes

- Drop trailing disambiguation suffixes such as "(Roma)" from POI names, and show the same name on Person pages.

## 0.25.10

### Patch Changes

- Make tapping places on the Rome map faster on phones.

## 0.25.9

### Patch Changes

- 1cc67c4: Highlight that the Rome map covers every place of interest in the city and its surroundings, including lesser-known places most guides leave out. Rewrite the homepage curiosity and open-knowledge sections, explain how AI helps Mira cover and connect places, enlarge homepage body text, and use one highlight colour throughout.

## 0.25.8

### Patch Changes

- Reorganize the Work in progress notice internally, with no visible changes.

## 0.25.7

### Patch Changes

- Reorganize the place and Person details panel internally, with no visible changes.

## 0.25.6

### Patch Changes

- Keep the selected place visible above the details sheet on phones.

## 0.25.5

### Patch Changes

- Format the source files with Prettier and check formatting on every pull request. No visible change.

## 0.25.4

### Patch Changes

- Search places on phones from a bar floating over the Rome map, like a map app, instead of from inside the filters panel.

## 0.25.3

### Patch Changes

- Shorten long photo attributions in image captions, keeping the full text on hover.

## 0.25.2

### Patch Changes

- Make the map comfortable on phones: open place details as a bottom sheet that starts as a half-height preview and drags up to the full Story; replace the full-width work-in-progress banner with a small "In progress" header label, shown on the map page as a slim one-time note on phones and tablets instead; reduce the Rome map header on phones to the city name and the Mira bird turned towards it, and show its tagline only where it fits on the header row; hide the map zoom buttons on touch screens, keeping the map north-up; make the required map credits smaller; and on phones tighten the homepage hero, place the Explore Rome button on the hero photo, replace the wide map screenshot with a direct map link, show the Mira numbers side by side, condense the curiosity points into short summaries, and move the source logo credits to the footer.

## 0.25.1

### Patch Changes

- Separate the Mira brand from the Rome title in the Rome map header: the city leads on the left, the Mira logo moves right beside the counts and theme switch with the version as a superscript, and every header item is vertically centred on one line.

## 0.25.0

### Minor Changes

- Make the way into the Rome map more visible from the homepage: a larger hero button, an "Open the live map" badge on the map screenshot, a "Start with Rome" button below the live numbers, and a closing "Rome is waiting." band. Each entry point reports its placement to Vercel Analytics.
- Soften brand panels: a paler yellow in light mode and atlas blue instead of brown in dark mode. Keep the "Read the Story" arrow readable on its yellow circle.

## 0.24.0

### Minor Changes

- Add a dark theme that follows the system setting, with a sun/moon switch in the homepage and Rome headers. The Rome map uses a dark blue basemap with readable labels in dark mode, and loading spinners use Atlas Blue on light surfaces and Mira Yellow on dark ones.

## 0.23.3

### Patch Changes

- Show the person name, or a quiet title placeholder, instead of the generic "Person" heading while a person loads.

## 0.23.2

### Patch Changes

- Keep mouse-wheel zoom working on the Rome map while the pointer is over a POI or its preview popover.

## 0.23.1

### Patch Changes

- Refresh the homepage map screenshot with the current Rome map, header, and catalog.

## 0.23.0

### Minor Changes

- Add authenticated Admin inventory and saved Story reads, including Source metadata, generation provenance and versioned shared Person relationships, without requiring local domain-content files for browsing.

## 0.22.12

### Patch Changes

- Replace the homepage steps with live counts of places and historical figures, frame the hero image with the background arcs, and highlight heading words in the story emphasis color.

## 0.22.11

### Patch Changes

- Clarify the homepage introduction to lesser-known places and connected People, widen its text layout, and raise the desktop hero image. Sort Related People by birth year only, hide single-photo navigation, and make map controls more compact with centered icons.

## 0.22.10

### Patch Changes

- Unify the homepage and Rome visual identity with a continuous blue background, clearer yellow accents, and architectural city icons.

## 0.22.9

### Patch Changes

- Show the Rome screen and a yellow spinner while the map loads, center the city header, and restore the filter tip above a more compact search field.

## 0.22.8

### Patch Changes

- Use Atlas Blue for the Rome header, homepage accents, and selection controls. Improve map marker clicks and previews, speed up map centering, and show portrait photos in full in place details.

## 0.22.7

### Patch Changes

- Retire the development-only editorial Admin. Keep the legacy visitor catalog and the authenticated content API used by Mira Admin.

## 0.22.6

### Patch Changes

- Refresh the Rome header and city icon, show published place and people totals above the map, and make the category panel easier to scan.

## 0.22.5

### Patch Changes

- Bring the Castel Sant’Angelo photo into view sooner on the homepage and limit how far visitors can zoom out on the Rome map.

## 0.22.4

### Patch Changes

- Highlight the selected place on the Rome map and center it with a smooth pan that takes longer for distant places.

## 0.22.3

### Patch Changes

- Enlarge and align the homepage logo, tighten the spacing above the map showcase, and refresh the Rome map screenshot from the live site.

## 0.22.2

### Patch Changes

- Keep Wikipedia language links visible in Story and Person details with an upward-opening menu, link to the OpenStreetMap homepage from the data sources section, and tighten the spacing above the homepage map preview.

## 0.22.1

### Patch Changes

- Credit OpenStreetMap alongside Wikimedia sources with local logos, and limit map zoom to 21.

## 0.22.0

### Minor Changes

- Add double-click filtering to show only one category and its subcategories on the map.

## 0.21.7

### Patch Changes

- Add Sport and Nature category icons and colors, and show filter pins for categories without subcategories.

## 0.21.6

### Patch Changes

- Open Rome at the Campidoglio with zoom 15, reduce empty homepage space, and use amber text emphasis with coordinated Story section colors.

## 0.21.5

### Patch Changes

- Open the Rome map at the Pantheon with a closer initial zoom to reduce marker crowding, while preserving direct POI links.

## 0.21.4

### Patch Changes

- Explain the meaning of Mira on the homepage and refresh the curiosity section with a dictionary-style introduction and a lighter detail layout.

## 0.21.3

### Patch Changes

- Highlight Mira's focus on art, history, and culture, introduce deeper city discovery, and refresh the homepage map screenshot.

## 0.21.2

### Patch Changes

- Limit map zoom out to a regional view and keep the preview arrow centered in a smaller container.

## 0.21.1

### Patch Changes

- Recognize Person names containing Unicode spaces when linking Story text, while preserving the original text and first-mention behavior.

## 0.21.0

### Minor Changes

- Add stable readable links for places and people, and persist licensed Person portraits in online publications.

## 0.20.4

### Patch Changes

- Restore missing People images, including Benito Mussolini, and retain Commons public-domain images when author metadata is absent and attribution is explicitly not required.

## 0.20.3

### Patch Changes

- Show Related People chronologically by birth date, with unknown dates first.

## 0.20.2

### Patch Changes

- Improve Story readability with distinct violet emphasis and sky-blue links, coordinated section colors, tighter drawer spacing, and consistent palette accents across visitor and admin controls.

## 0.20.1

### Patch Changes

- Improve Story readability with inline Person links, distinct section colors and icons, and a chronological History timeline. Make selected map markers more visible, simplify search result subtitles, and slightly enlarge the Mira wordmark in the Rome header.

## 0.20.0

### Minor Changes

- Persist category deletion from Mira Admin, retaining unrelated assignments and preventing automatic recreation of deleted categories.
- Prefer English, then Italian Wikipedia titles for public POI names, and improve drawer loading feedback and map preview presentation.

## 0.19.0

### Minor Changes

- Add authenticated category hierarchy moves with atomic rule and POI assignment updates, preserving selected children and the visitor filter freshness boundary.

## 0.18.0

### Minor Changes

- Add an authenticated category rename operation that preserves category identity and POI assignments while updating visitor filter names.

## 0.17.2

### Patch Changes

- Refine homepage spacing and yellow brand accents, improve filter checkbox contrast, and add distinctive navigation arrows to discovery and map preview cards.

## 0.17.1

### Patch Changes

- Unify Mira typography across public pages, align and enlarge the bird wordmark, and use the bird favicon. Style Story Markdown with Tailwind Typography and refine POI preview and drawer titles with a restrained yellow accent.

## 0.17.0

### Minor Changes

- Accept automatic type classification reasons and new category definitions with atomic POI assignment updates, preserving manual decisions and rejecting stale results.

## 0.16.0

### Minor Changes

- Persist shared type rules and atomically recalculate category assignments for affected catalog POIs and accepted acquisition updates.

## 0.15.0

### Minor Changes

- Persist accepted POI Wikidata type acquisitions through the authenticated content API, with revision and catalog identity checks and no changes to visitor publication or category assignments.

## 0.14.0

### Minor Changes

- Add authenticated online category catalog reads and creation with conflict checks coordinated with POI category saves.

## 0.13.3

### Patch Changes

- Introduce the Mira bird logo across the home, Rome map, admin, and browser icons, with light and dark palettes. Add restrained yellow accents and a prominent work-in-progress notice, and update the remaining atlas copy to Mira.

## 0.13.2

### Patch Changes

- Allow browsers to opt out of Web Analytics using the va-disable localStorage flag.

## 0.13.1

### Patch Changes

- Add Vercel Web Analytics to track page views across the application.

## 0.13.0

### Minor Changes

- Add authenticated POI category baselines and independent category saves with conflict detection and safe retries.

## 0.12.2

### Patch Changes

- Rename the public product branding and repository references to Mira.

## 0.12.1

### Patch Changes

- Prevent POI previews from flashing stale content when moving between map markers and from reattaching on repeated hover or focus. Replace the Arts & Culture palette with a paintbrush and make the Religion icon white for consistency.

## 0.12.0

### Minor Changes

- Open published POI images in a centered gallery with thumbnails, keyboard and swipe navigation, image credits, and explicit loading and retry states.

## 0.11.1

### Patch Changes

- Open category filters by default and use consistent sidebar typography. Retry intermittent SSL negotiation failures in public content reads and sanitize errors shared by concurrent requests.

## 0.11.0

### Minor Changes

- Show published online Stories, image galleries and linked People on the Rome map, retaining local-only POIs while using the complete online version for matching places. Cache online reads for up to 60 seconds and keep the homepage unchanged.

## 0.10.0

### Minor Changes

- Add Bearer-authenticated admin content APIs for catalog synchronization, Story and Person saves, and online version baselines, while preserving the existing visitor reads.

## 0.9.5

### Patch Changes

- Refresh the homepage Rome map screenshot with more visible places, an Ara Pacis preview, and the Castel Sant’Angelo detail drawer.

## 0.9.4

### Patch Changes

- Credit Wikipedia, Wikidata, and Wikimedia Commons on the homepage, explain AI's supporting role, and add Wikipedia's icon to Story links.

## 0.9.3

### Patch Changes

- Show a concise Story preview and a large Rome map on the homepage, and explain that visitors can explore further on Wikipedia.

## 0.9.2

### Patch Changes

- Group place filters into six parent categories with matching colors and solid icons in the sidebar and map markers, and improve subcategory spacing and selection visibility.

## 0.9.1

### Patch Changes

- Reject Wikimedia collections and generic concepts as POI sources, revalidate saved sources before resuming generation, and correct affected Rome content.

## 0.9.0

### Minor Changes

- Add name search for published places with keyboard-accessible suggestions and map navigation. Keep active filters unchanged when opening an excluded search result, and compact discovery headers and drawer close controls.

## 0.8.1

### Patch Changes

- Ignore local worktree backups and simplify worktree cleanup instructions.

## 0.8.0

### Minor Changes

- Paginate the admin POI and People tables on the server, preserving global search, POI filters and sorting, independent URL state, and automatic generation across the catalog.

## 0.7.0

### Minor Changes

- Add newest/oldest generation sorting to admin POIs, keep missing checkpoint dates from interrupting catalog loading, and show non-blocking Wikipedia source warnings as completion notes. Correct the Seven Spheres Mithraeum identity and save updated Rome Stories, People source contexts, and POI classifications.

## 0.6.6

### Patch Changes

- Fix map preview cleanup errors by rendering POI previews within the page's React tree.

## 0.6.5

### Patch Changes

- Simplify automatic Story generation with start/pause controls and no numeric limit. Finish the current POI before pausing, retain diagnostic logs, remove saved queue restoration, and compact the table toolbar and pagination footer.

## 0.6.4

### Patch Changes

- Polish the Rome header and discovery panel. Keep a single native MapLibre navigation control with a live numeric zoom level beside the Story drawer, and preserve the open Story when using map controls. Update the Porta San Giovanni Story.

## 0.6.3

### Patch Changes

- Add an All checkbox for admin status filters. Resolve ambiguous Related People by excluding non-human Wikidata candidates, show remaining identity candidates in errors, recognize confirmed Wikidata redirects when linking POIs, and retry temporary Ollama gateway failures.

## 0.6.2

### Patch Changes

- Add the Villa POI category and classify Domus Aurea as a villa.
- Keep non-blocking Wikipedia source warnings separate from generation errors and retry temporary Wikidata rate limits when acquiring POI types.
- Update generated Stories, People, and POI categories.

## 0.6.1

### Patch Changes

- Give the admin POI table more space with compact controls and an expanded view, and keep type mapping notifications at the bottom of the viewport.

## 0.6.0

### Minor Changes

- Add discreet Wikipedia links to Stories and People, with additional cited languages in a compact disclosure and every article opening in a new tab. Preserve source URLs in versioned content so links remain available in production without local Source snapshots.

## 0.5.2

### Patch Changes

- Highlight the selected POI in green while keeping map previews above markers and preserving native marker borders. Improve the filters panel with a compact fixed header, aligned category rows, and full-row accordion controls separate from checkbox selection.

## 0.5.1

### Patch Changes

- Prefer meaningful paragraph breaks in generated Story introductions and topic descriptions, and preserve newly generated Rome gate content and related People.

## 0.5.0

### Minor Changes

- Add Markdown formatting to Story introductions and topic descriptions, with spaced paragraphs, selective highlighted bold, italics, lists, and links. Preserve existing plain-text Stories and their emphasis metadata.

## 0.4.0

### Minor Changes

- Generate English Stories and People from complementary Wikipedia editions in English, Italian, French, German, and Spanish, selected using the countries of the POI and Person. Preserve source references and continue with available editions when others are missing. Retain only Related People named in the Story text, develop meaningful source-supported details, and rename the Design section to Architecture.

## 0.3.0

### Minor Changes

- Add optional, selectively chosen bold and warm-colored emphasis to Story introductions and topic items. Enrich three Rome reference Stories and update editorial guidance for descriptive, source-grounded content.

## 0.2.8

### Patch Changes

- Refine POI categories and manual type mappings for monuments, gardens, religious sites, and archaeological sites.

## 0.2.7

### Patch Changes

- Group religious sites under one category and identify them with yellow map markers and matching category filters.

## 0.2.6

### Patch Changes

- Share local Sources, acquired Types, generation checkpoints, progress, and diagnostic logs across checkouts through an external data directory, while keeping versioned content and public snapshots specific to each branch.

## 0.2.5

### Patch Changes

- Keep Type mappings in a single vertical scroll area, align rule actions to the right, and use accessible category action icons without horizontal overflow.

## 0.2.4

### Patch Changes

- Recover the Story queue after connection loss by checking server progress before continuing. Keep manual stops and Ollama usage-limit pauses manual, and allow category editing during long Story generations.

## 0.2.3

### Patch Changes

- Sort categories and subcategories alphabetically in the admin and category summaries.

## 0.2.2

### Patch Changes

- Show inherited parent categories in the admin type mappings list.

## 0.2.1

### Patch Changes

- Add generated Rome stories, selected images, and people, and update the POI catalog and category mappings.

## 0.2.0

### Minor Changes

- Add a collapsible category filter tree with an All categories checkbox, consistent parent selection states, a selection summary, alphabetical ordering, and a wider visitor filter drawer.

## 0.1.7

### Patch Changes

- Preserve saved POI categories during catalog regeneration when local Wikidata type files are unavailable.

## 0.1.6

### Patch Changes

- Fix automatic scrolling on the first opening of the Story queue dialog by attaching scroll observers when the content mounts.

## 0.1.5

### Patch Changes

- Validate Story Content, People, and image candidates before saving, preserving existing content when validation fails.

## 0.1.4

### Patch Changes

- Display the application version in the home footer and the Rome map and content admin headers.

- Validate saved People and Main Image Candidate files before using them, reporting malformed fields and inconsistent references with the affected file path.

## 0.1.3

### Patch Changes

- Expand Rome content with 110 generated stories, 339 related people, selected image metadata, and enriched POI categories.

## 0.1.2

### Patch Changes

- Update next from 16.3.5 to 16.3.8.

## 0.1.1

### Patch Changes

- Fix release tagging by disabling automatic package manager caching in the tag job.

## 0.1.0

### Initial tracked release

- Track application releases with a version, changelog, and Git tag. Expose the built version and commit at `/api/version`.
