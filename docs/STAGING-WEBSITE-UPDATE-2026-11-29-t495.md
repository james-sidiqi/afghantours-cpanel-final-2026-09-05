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
2. Watermelons: CARD ONLY. James's pick (pile of watermelons with one cut melon) matches the existing repo image
   `food/produce/watermelons/hero.webp` (295x355, sha256 c90a5440). It is now the Watermelons card image (and its card thumb)
   with focal point 25% 70% so the cut melon stays in frame. Provenance still to be verified by the owner.
   Detail page left unchanged (generic Food & Culture hero): its hero is full-bleed, so a 295px-wide source would be
   upscaled far beyond 1.3x (about 5x at 1440). A full-size original is needed for the detail hero.
   The handoff's `01-watermelons-pile-with-cut-melons` was NOT used: it is the globally rejected Farah watermelon photo
   (sha 139f482f). `farah-watermelon/` stays rejected (global rule + retired-route audit).
3. Activities hero: DONE. Owner skier photo (`skier.webp`, 1242x1226; master images-activities-skiing-ski-summit) at
   `experiences/activities/hero/hero.webp` (+ thumb), also the page share image. Desktop/tablet focal point 50% 50%
   (head to knees inside the 380px desktop band); phones use 50% 95% so the skier's head and upper body sit above the
   copy, with a phone-only overlay that is lighter at the top and darker behind the text. The handoff's
   `02-activities-skier-mountains` (arms raised) was NOT used. skiing/gallery-02 is kept as a file.
4. About > Routes That Can Change: DONE. Owner snow-road photo (master Page Images/Why/routes-that-can-change) at
   `page-assets/editorial-pool/road-conditions/cleared-snow-road.webp` (+ thumb), focal point 50% 55%, new editorial entry
   `cleared-snow-road` with alt text. The rockfall photo stays in the editorial pool and on Safety and FAQ.

Originals for all four are in `unpublished-assets/originals/owner-approved-20261129/` (not deployed).

## Tests (headless Playwright, Chromium + WebKit; WebKit automation is not iPhone testing)
- Featured carousel: 558 checks, 0 failed (Home and Tours, 9 widths, both engines).
- Owner photos (Activities hero, About routes image, Watermelon card and detail) at 320, 375, 390, 430, 768, 820, 1024,
  1180, 1440: 306 checks, 0 failed. The focal points (skier head, torso and hips; person head and feet; cut melon) are
  computed inside the rendered crop, the photos load, there is no horizontal overflow, the watermelon detail page never
  shows the rejected photo, and there are no JS errors.
- Repo checks: build, audit:site (0 errors), audit:retired, test:release, images, internal links (0 broken), slugs,
  inquiry, tour image identity, booking data (0 errors), funnel, test:browser 30/30.
