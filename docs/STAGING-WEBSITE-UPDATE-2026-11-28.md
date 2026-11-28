# Staging website update — 28 November 2026

Branch `staging-images-20261126`. Staging only; production not approved.

## Image reference recovery
- 112 outdated image references restored to existing renamed files by **exact SHA-256 match** against the
  file's earlier version in Git history (`docs/image-integration/reference-recovery-20261128.csv`).
  Includes the seven verified replacements in the brief. No unrelated photograph substituted.
- 16 `gallery_folder` values in `data/attractions_master.csv` pointed at folders that never existed; cleared
  (the attraction template already treats a missing folder as "no gallery").
- Rejected photographs stay excluded after renaming: byte-identical copies of rejected files were added to
  `src/data/rejectedImages.ts`, and renamed copies of `gallery_exclude` entries were added to the exclusion lists.
- Source image audit (`scripts/audit-images.mjs`): 128 missing → 0.

## Hero media
- Tours: compact video hero via shared `PageHero` (muted, loop, inline, WebP poster, static-photo fallback on
  playback failure, hidden for `prefers-reduced-motion`). One H1.
- Activities, Return Journeys, Specialist Services: photographic heroes with a shared navy overlay (`.at-photo-hero`).
- Safety › Insurance & medical planning: AI-generated illustration with caption (no policy text changed).
- Tour galleries: tour-specific gallery folder first; placeholders, rejected, missing and byte-identical
  repeats skipped; mosaic adapts to 1–5 distinct photos.

## National map (Destinations page, `#map`)
Layers: regions, provinces, primary hubs, secondary cities, attractions (existing SVG glyphs), the four authorized
airports, border crossings (reference only), reviewed reference road tracks (owner-approved/preferred variants;
labelled subject to confirmation). Hotels layer is disabled until verified coordinates exist. Exterior mask #343B40.
