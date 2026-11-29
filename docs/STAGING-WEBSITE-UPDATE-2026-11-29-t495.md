# Staging update 2026-11-29 (t495): owner photo selections and Featured Tours carousel

Built on release at-20261129-354638c2 (deployed on staging and verified by James). No other scope; cosmetic work stays frozen.

## Featured Tours (Home and Tours pages): `src/components/FeaturedTours.astro`
- The original large card from at-20261128-9eb870a0 (source 3119f47d) is restored unchanged: full width and height,
  large photo, 2rem corners, Scheduled Departure / Private Tour label, season, title typography, duration / category /
  difficulty badges, starting price with the shared-departure qualifier, full description, route summary,
  Preview Details and View Full Itinerary, original padding and spacing.
- Functional change only: all 10 featured tours sit in one horizontal scroll-snap track (one full card per view),
  swipe / trackpad scroll, smooth scrolling, prev/next arrows (48px, keyboard-focusable, disabled at the ends),
  arrow keys on the focused track, and a `1 / 10` indicator (`aria-live="polite"`). No autoplay; reduced motion
  switches to instant scrolling. Off-screen cards are `inert` so keyboard focus stays on the visible card.
- Cards share the tallest card's height so no text is clipped; the original card shadow is drawn behind the track.
- The small tour-selector cards (and the phone mini-carousel from 354638c2) are removed at every width.
- Measured against 9eb870a0 at 390 / 820 / 1440: card width, image size, title and body font sizes, padding and corner
  radius are identical; only the height grows to match the tallest card.
- `scripts/browser-test/inquiry.spec.mjs`: the featured booking test steps the carousel to Weekend in Kabul and uses
  Preview Details, then the preview's contact link (all projects).

## Photos (owner-approved, recorded in `docs/image-register-t495.csv`)
1. Glassblowers of Herat & Saffron Tea: DONE. Original repo photo `experiences/cultural/glassblowers-of-herat/hero.webp`
   (molten glass on the pipe) is the card image, detail hero and share image again; its `gallery_exclude` entries are removed.
   The gallery keeps the furnace (gallery-01) and coloured glassware (gallery-02) photos; gallery-03 is unchanged.
   No rejection-register entry conflicted (the only Glassblowers entry rejects the Herat city panorama).
   Original preserved in `unpublished-assets/originals/owner-approved-20261129/glassblowers-of-herat/`; web copy re-encoded
   at the original 2006x784 (1.57 MB -> 0.11 MB); thumb regenerated. A shared focal-point rule in `global.css`
   (`object-position: 27% 50%`) keeps the molten glass in the phone hero and phone card crops.
2. Watermelons, 3. Activities hero (skier), 4. About > Routes That Can Change (snow road): NOT YET APPLIED.
   The three owner attachments were not available to the build agent. Planned paths are in the image register;
   `unpublished-assets/originals/owner-approved-20261129/` is the master/originals location (not deployed).
   Note: `public/assets/images/food/produce/watermelons/` already holds an older 295x355 stacked-watermelon image
   (commit 0a36b06f); it is left untouched and the owner photo is planned for `food/produce/watermelon-market/`.
   The rejected `farah-watermelon/` photo stays rejected (global rule + audit).
