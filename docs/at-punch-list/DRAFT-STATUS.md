# AT-001–AT-015 — reviewable draft

This pass delivers a draft PR, not completion of all 15 items. No merge, hosted staging, deployment, credentials/MFA, databases, BYOT or Quote Desk changes. Grokbot owns hosted verification. “Tested” below means the specified local evidence only; it does not mean staging approval or real-device Safari verification.

| Issue | Status | Saved evidence / remaining work | Grokbot staging check |
|---|---|---|---|
| AT-001 Map coverage | **Blocked** | Filtering, selection, search, reset and map/card synchronization tested. Reconciliation documents 31 subjects and 4 reviewed location/area pins. Full coverage needs reviewed coordinates for 29 subjects; no planning hubs were turned into venues. | Confirm four eligible pins, all three category options, pending-location states and actual tile/fallback behavior. |
| AT-002 Culinary background | **Tested** | Existing approved meal photograph reused; focused before/after screenshots at 390/768/1440. | Check the food photo, contrast, crop and existing link. |
| AT-003 Return card | **Tested** | Same approved Diaspora family photo; all three people retained; responsive derivatives preserve the master. | Check subject crop and card destination. |
| AT-004 Eid Gah | **Blocked** | Exact original owner PNG still unavailable. Existing image/credit remains; no substitute used. | Do not report restored until the exact PNG is attached and integrated. |
| AT-005 Borders | **Pending** | All four published pages have the requested arrival wording and local template checks. Current distances/times and entry conditions remain unverified. | Verify four exact crossing routes, counterpart/hub context, current operational wording and internal map links. |
| AT-006 Internal maps | **Tested** | Seven-width focused checks cover stable IDs, selected card/pin, province context, zoom 12 and return link. Footer/office map actions remain internal; attribution stays external. | Open each crossing deep link, check location/zoom/return; confirm office action. |
| AT-007 Capacities | **Pending** | Three owner-confirmed Budget vehicles and guided-guest filtering tested. Matrix lists all 14 offerings; other 11 need physical/recommended/guide allocation confirmation. No pricing or Desk/BYOT logic changed. | Verify 2 guests + 1 guide limits, shared-seat wording and unknown-capacity handling. |
| AT-008 Contact consolidation | **Tested** | Generic card actions consolidated; existing browser inquiry checks verify retained food/cultural/culinary identity, dialogs and input/error behavior. | Check contextual page-level Contact Us and existing inquiry endpoints without submitting real customer data. |
| AT-009 Transport stories | **Blocked** | Arrival / Explore / Connect carousel implemented and tested. Section B needs the original specified transport photographs. | Check manual swipe/arrows/chapter controls and landscape images; Section B is not complete. |
| AT-010 Transport mobile | **Tested** | Landscape service images and six preserved planning principles; saved responsive and focused screenshots. | Check phone crops, full descriptions and compact divided standards. |
| AT-011 Tour rails | **Tested** | Shared horizontal collection, original preview dialog and booking labels retained. Tablet/landscape fix passed seven-width ratio/control checks. All Tours remains a grid. | Check swipe/keyboard/arrows, three desktop cards, phone next-card preview and booking/detail actions. |
| AT-012 Image performance | **Pending** | Diaspora image delivery and logo derivatives preserve masters. Saved cold-load samples are illustrative and predate the latest header optimization. New header/background delivery gets a narrow resume check; no new LCP claim. | Measure hosted cold/mobile LCP, CLS, transfer sizes and cache/server behavior; homepage target remains unverified. |
| AT-013 Discovery cards | **Tested** | Shared landscape cards for activity/cultural/culinary catalogs; seven-width checks, visible Birding photo and landscape checks saved. Counts/content preserved. | Check readable 2-column phone grid, narrow fallback, images and links. |
| AT-014 Icons | **Pending** | Three-pin preview only: teapot, box camera and unchanged original Activity source, at 31/42 px and enlarged. Clearly labeled map mockup. | Obtain Amir’s explicit approval; do not integrate a full new collection. |
| AT-015 Policies | **Tested** | Exact approved wording/dates preserved except five authorized link targets. Existing dedicated routes, legacy hub IDs, contents links and 27 policy/privacy tests pass. | Check direct/legacy anchors, mobile contents, print layout and legal wording/dates. |

## Existing baseline failures — separate from issue status

These were saved before this resume and were **not fixed or rerun in this pass**:

- **55 baseline integrity errors**: [full saved list](baseline-integrity.txt).
- **57 missing source references**: [full saved list](baseline-source-references.json).

They remain failures of the repository’s fail-closed QA gate. They must not be represented as passed checks. The saved built-output scan separately found **0 missing URLs across 1,046 image URLs**, and **0 broken targets across 23,404 internal links**. The historic source-audit counts are not the built-output counts.

## Evidence reused

- Build: 314 pages; sitemap 306 URLs.
- Browser suite: 63 cases passed in the broad run; all 18 corrected cases passed on targeted rerun, covering the suite’s 81 cases. This is not described as a single uninterrupted green run.
- Seven widths: 320, 375, 390, 430, 768, 1024, 1440; additional landscape 844×390 and 1180×820.
- 27 policy/privacy tests, 139 JavaScript booking-core tests, 11 packager tests.
- [Final focus checks](final-focus-tests.json), [landscape checks](landscape-tests.json), [browser evidence](release-browser-tests.json), [first batch](first-batch-tests.json).
- [Visual index](VISUALS.md), [implementation detail](RELEASE-REVIEW.md), [asset register](asset-change-register.json), [capacity matrix](vehicle-capacity-matrix.json), [map reconciliation](map-reconciliation.json).
- Latest narrow resume check is recorded in `resume-targeted-tests.json`; it verifies only affected header/image delivery and the near-complete tablet layout.

PHP CLI checks were not run locally because PHP and the managed package helper are unavailable. No live email, booking persistence, staging, real iPhone/iPad/Android or Safari verification is claimed.

## Staging handoff

Use [STAGING-AND-ROLLBACK.md](STAGING-AND-ROLLBACK.md) and the exact hashes in [release-manifest.json](release-manifest.json). The kit is a static delta against `de515822`, with before/after hashes and a rollback archive. It preserves protected server paths and performs no deletions. Grokbot must verify the hosted baseline and backup before any separately authorized staging. No source ZIP, icon mockup, credentials, PHP, database or private data belongs in the static upload.
