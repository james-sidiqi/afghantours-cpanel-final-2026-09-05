# AT-001–AT-015 draft review

**Resume scope:** [DRAFT-STATUS.md](DRAFT-STATUS.md) is the current tested/pending/blocked register. Saved evidence is reused; the 55/57 baseline audit failures are listed separately and were not rerun in the draft-delivery pass.

This is a **partial, local review candidate**. Do not merge or deploy it. Grokbot owns hosted staging and live. AT-014 is a three-pin concept only; full icon production and integration require Amir’s approval. AT-004 still requires the exact original PNG.

## Source and recovery

- Repository: `james-sidiqi/afghantours-cpanel-final-2026-09-05`.
- Baseline: `de5158222a758ede535f9c4f29349421ec080edf`, static release candidate PR #67, based on `54ff3cc5`. The baseline’s 128 map points/three default experience pins match the supplied handoff. This is source provenance, not independent proof of the currently hosted version.
- Branch: `review/at-punch-list`, based directly on that baseline, with no merges from the quotation/BYOT branches.
- Initial working tree was clean. No existing edits were overwritten.
- Local source/public snapshot: `/workspace/backups/afghantours-de515822-source-public.tgz`; 712,189,068 bytes; SHA-256 `416e6f92ca8975373f6d8e3e8d63222af8043c67e3cdec6df46592412277b9a3`. This backs up the checked-out source/public tree; Git preserves the exact baseline and the baseline build is separately retained at `/workspace/afghantours-before`. It is **not** a backup of hosted PHP, customer records, databases, authentication or hosting configuration. Grokbot must verify a complete hosted backup before any hosted work.
- No hosting version, private hosted staging, live mail, booking persistence or real customer flow has been verified here.
- Public pricing/booking data, server/PHP, credentials, MFA, databases, `.htaccess`, and the separate BYOT/Quote Desk redesign are untouched. Policy source wording/dates remain byte-identical except the five explicitly authorized Terms link targets. Decorative Policy eyebrows and contents navigation are outside the verbatim document articles.

## Issue register

“Implemented” describes code; verification scope is explicitly limited to local checks. Blocked items are not resolved.

| ID | Status | Correction and limits |
|---|---|---|
| AT-001 | Blocked | Replaced the three-only kind/category filter with an explicit generated experience whitelist. Removed planning-hub venue pins. All 31 published subjects are selectable; four reviewed location/area pins remain: three Buzkashi grounds and the existing Koh-e-Baba skiing area. Ten culinary subjects, eleven other cultural subjects and eight other activities have no reviewed public site coordinates. See `map-reconciliation.json`; zero invented coordinates. Subject-specific new cultural/culinary pins remain gated by AT-014. |
| AT-002 | Implemented | Destinations culinary band reuses the existing approved Afghan meal hero. Heading, copy, link and layout retained. |
| AT-003 | Implemented | Homepage Return Journeys card resolves the Diaspora hero from the authoritative return-journey catalog. The existing photograph shows the two men and girl; contain sizing preserves all three subjects. Original bytes remain unchanged. |
| AT-004 | Blocked | Exact original Library PNG is not accessible with available Library tools. No December JPEG or other substitute used. Existing Eid Gah imagery/credits remain pending the original PNG; do not call this corrected. |
| AT-005 | Implemented | All four published crossing detail pages preserve province, country, counterpart and coordinates, add the exact requested arrival-planning wording and hub-specific onward planning, and use internal map links. Distances, travel times, operating hours, foreign-traveler restrictions and current entry procedures remain unverified and are not invented. |
| AT-006 | Implemented | Shared `InternalMapLink`, stable `place` deep links, map centering/selection and a validated same-origin return link. All four external OSM crossing navigation links and the footer’s office map destination are internal. Map-provider attribution links remain. Other existing page maps remain in-page; legacy backup source files are inactive. |
| AT-007 | Awaiting Owner Approval | Budget Taxi, Sedan and SUV show Driver + 4, recommended 1–3, guided 2 guests + 1 guide. The guided-guest filter uses confirmed limits only; remaining private offerings stay visible without a size constraint and require confirmation when filtering by guided guests. Shared bus seats remain a separate service. `vehicle-capacity-matrix.json` documents all 14 existing public offerings and distinguishes raw catalog limits from physical seating/guide allocation. No cost, price, Desk or BYOT logic changed. |
| AT-008 | Implemented | Shared `PageContactCard` replaces per-vehicle/service generic contact links and four repeated food-detail contact actions. Catalogs, food pages, hotels, transportation and borders use contextual page-level contact. Real inquiry forms, tour/booking actions, detail links and hotel/attraction-specific modal inquiries are retained. |
| AT-009 | Blocked | Shared storytelling carousel supports manual swipe, arrows, keyboard scrolling, chapter controls, landscape images, separate text and reduced motion. Arrival / Explore / Connect uses existing approved photographs. Required Section B originals (donkey-drawn car, overcrowded taxi, motorcycle, white/red 4Runners with pickup, snowy tour SUV, passenger coaches, luggage loading) were not found in this checkout or named tracked assets. No stock replacements or empty galleries created. Supply their exact assets/paths to finish Section B. |
| AT-010 | Implemented | Transportation service media is landscape above copy on phones; the six original planning principles/descriptions remain in a compact divided icon-and-text list. |
| AT-011 | Implemented | Shared `HorizontalCollection` renders featured, related and activity-linked tour collections with snap/swipe, arrows, keyboard access and reduced motion. Featured preview dialogs and source price/duration/booking data remain. All Tours directory remains a grid. |
| AT-012 | In Progress | Return Journey primary hero is now an eager, high-priority HTML image with proportional 640/960 px WebP derivatives (101,524 / 204,678 bytes versus the unchanged 449,668-byte master), discovered without waiting for its CSS background rule. Transportation hero is explicitly prioritized. Original photographs remain intact. Birding has a valid approved Peacock asset, passed through the discovery card. Local before/after measurements are reported separately; local results cannot establish live cache/server/network performance or real-device LCP. Site-wide hero audit is included; remaining CSS-background patterns need measurement before further changes. |
| AT-013 | Implemented | Shared `DiscoveryCard` used by activities, cultural and culinary catalogs: landscape photos, complete descriptions, exact existing metadata, accessible full-card links and original activity pins. Two columns on suitable phones, one below 375 px. No new cultural/culinary icon collection integrated. |
| AT-014 | Awaiting Owner Approval | `icon-preview/index.html` and `three-pin-preview.png`: two editable SVG concepts plus an unchanged original Hiking pin source. Normal 31 px, selected 42 px, enlarged samples, category legend/filter concept and an explicitly labeled mobile-map mockup. Mock placements are not coordinates. No full icon inventory produced or integrated. |
| AT-015 | Implemented | Policies hub now links to the same three dedicated URLs. Legacy `#privacy`, `#terms`, `#cancellation-refund-rescheduling` IDs remain on hub cards. Shared desktop sticky/mobile collapsible contents lists link to existing section IDs. All Policies, back-to-top and print styles added. Exactly five old Terms links now point directly to dedicated policies. Legal wording/dates preserved. |

## Verification and evidence

- `first-batch-tests.json`: policy/navigation/source-text and experience filter checks at 320, 375, 390, 430, 768, 1024 and 1440 px.
- `release-browser-tests.json`: final cross-page checks, including featured modal, guided capacities, story movement, real map-marker/card synchronization, 31/42 px selection, deep links and return navigation.
- `screenshots/`: labeled before/after desktop/tablet/mobile captures from the exact baseline and this branch; additional focused captures show below-fold changes.
- Headless system Chromium with viewport emulation. These are **not** real iPhone/iPad, Android or Safari results. Live external map services can vary; the tested map includes local geometry and fallback behavior.
- Existing build/audits, booking policy/privacy tests and packager results are recorded in `validation.txt` after final execution. Performance measurements and their limitations are in `performance.json`.

## Remaining inputs

1. Original Eid Gah PNG, exactly the Library asset identified in the handoff.
2. Reviewed public site coordinates/source evidence for the 29 unmapped subjects. Hub centers, route contexts and a venue name alone cannot establish a public venue.
3. Confirmed physical/recommended/guided capacities for the other eleven public offerings, including luggage constraints; no automatic pricing/system changes.
4. Exact Section B transport-story photographs/paths.
5. Current, verified crossing-specific distances/times/operational restrictions if these are to be published.
6. Amir’s explicit three-pin concept approval before completing AT-014.
7. Grokbot’s hosted baseline/backup confirmation and staging results; real-device Safari checks remain outstanding.

## Existing test compatibility

The initial repository suite found a duplicate featured-control regression (fixed), the obsolete food CTA selector (updated to the single context-preserving action), and tests targeting the retired Leaflet `[data-national-map]` interface. The Leaflet country test was reproduced failing against the untouched pinned baseline. The original all-suite attempt was interrupted; unrun cases are not passes.

The old map tests now exercise the actual MapLibre explorer and itinerary components, including scope selection, province masks, region filtering, photo cards, day controls, verified experience coverage, zoom, and card/pin selection. A 57-page visual loop has an explicit longer timeout; its assertions remain active. The final full suite result is recorded in `validation.txt`.

The pinned baseline also fails historical verbatim-policy checks because of the decorative Policy eyebrow inside document articles. The candidate removes that decoration and preserves actual legal text; all 27 policy/privacy checks pass.

## Release gates still open

The unchanged baseline source scanners report 57 missing source references and 55 strict integrity errors, largely historical gallery/audit records and empty gallery directories. Both counts were reproduced against the untouched baseline; the candidate introduces no new missing source references. These are still failures of the repository's fail-closed QA gate, not passes. The built HTML image scan has zero missing URLs. No exception or weakening of those source-audit gates was added.

PHP CLI is unavailable in this environment and the managed package helper is absent. PHP lint/core/parity/mail/integration checks are **not run**, not passed. JavaScript booking-core, privacy/legal and browser inquiry checks are separately reported. Hosted staging/live behavior and real Safari/device checks remain unverified. Do not treat this draft as approved for staging or production.

## File-level review map

| Issues | Main source files |
|---|---|
| AT-001 | `scripts/build-experience-map.mjs`, `public/maplibre-explorer/{experiences.js,review.js,index.html}`, `package.json` |
| AT-002 | `src/pages/destinations/index.astro` |
| AT-003 | `src/components/CustomTours.astro` (reads the unchanged return-journey catalog) |
| AT-004 | No image replacement; exact original PNG pending |
| AT-005/006 | `src/pages/border-crossings/[slug].astro`, `src/components/InternalMapLink.astro`, `src/layouts/Footer.astro`, `public/maplibre-explorer/review.js` |
| AT-007 | `src/components/VehicleCatalog.astro`; review matrix in this directory |
| AT-008 | `src/components/PageContactCard.astro`, transportation/food/hotel/activity/cultural/culinary/border page templates |
| AT-009/010 | `src/components/StorytellingCarousel.astro`, `src/pages/transportation/index.astro`, `src/styles/global.css` |
| AT-011 | `src/components/HorizontalCollection.astro`, `FeaturedTours.astro`, `cards/TourCardGrid.astro`, activity/tour detail templates |
| AT-012 | `scripts/optimize-at-diaspora.mjs`, the two `afghan-diaspora-heritage-{640,960}.webp` derivatives, Return Journeys detail and homepage card templates, transportation hero |
| AT-013 | `src/components/DiscoveryCard.astro`, activity/cultural/culinary catalog templates, shared styles |
| AT-014 | `docs/at-punch-list/icon-preview/` only; not public-site icon integration |
| AT-015 | `src/components/PolicyDocument.astro`, policy index/dedicated document templates, five link targets in `src/content/legal/terms-and-conditions.md` |

Generated `dist/` is a separate commit. The exact staging payload and before/after hashes are listed in `release-manifest.json`. Test scripts and results live alongside the report or under `scripts/browser-test/`; neither is deployed by the static allowlist.
