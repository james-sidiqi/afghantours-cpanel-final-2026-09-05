# Staging website update — 29 November 2026 (mobile design brief)

Branch `staging-images-20261126`. Staging only; production not approved and not touched.
Brief: `website-mobile-design-brief-2026-11-29.txt` (27 sections). Desktop layouts are substantially unchanged
except where the brief names them. No prices, schedules, inclusions, hotels, visa/permit/safety claims,
testimonials or statistics were added. Cosmetic scope is frozen after this batch.

## Shared components and styles (fixed once, used everywhere)
| Component / style | Change | Brief |
|---|---|---|
| `src/layouts/Header.astro` | ≤599px: 60px bar, Contact Us moves into the menu (full-width), logo + full name + tagline + Menu stay; ≤389px tagline wraps, Menu label hidden; toggle ≥44×44; menu height uses `100dvh` (address-bar safe) | §3 |
| Floating WhatsApp (`global.css`, `BaseLayout.astro`) | Smaller phone button (48px), safe-area insets, hidden while the menu, any dialog/popup/gallery is open or a form field is focused; fades out whenever a link/button/field/map control passes beneath it; hidden while a legal document, the national map or a marked control row (`data-hide-whatsapp`) is in its strip | §3 |
| `FeaturedTours.astro` | Phone swipe carousel (82% cards, next card peeks, photo · class · name · duration/characteristics · starting price + qualifier · one “View itinerary” link, prev/next buttons, arrow keys, scroll-snap, no autoplay, reduced-motion aware). Oversized desktop preview hidden on phones; desktop unchanged. Home and Tours | §4 |
| `CustomTours.astro` | Full-height images; approved descriptions; compact phone cards | §5 |
| `.at-hcard` pattern (`global.css`) | Shared phone horizontal card (108px image, 12px radius, 2-line clamp). Used by `AttractionPopupGrid` (attractions index, hubs, provinces, regions, attraction pages), cultural index, culinary index, transport services | §2 §6 §12 |
| `HeroPhotoGallery.astro` | Now the single attraction hero (Babur’s Gardens design); placeholders, rejected, missing and byte-identical images removed; single photo → clean single banner + “View photo”; no photo → plain navy banner; no empty containers | §7 |
| `PageHero.astro`, `.at-photo-hero` | Faded navy overlay, visible photo, lighter text shadow, compact phone height/type | §8 |
| `.legal-doc` (`global.css`) | Shared legal presentation: no hero, compact heading under the header, readable measure; wording untouched | §13 |
| `src/data/imageRejections.json` + `rejectedImages.ts` | Two exclusion categories: global and placement-specific, matched by path, folder and SHA-256 | §21 |
| `AttractionMap.astro` | City labels appear from zoom 7 (hub labels always); `afghantours:focus-province` event focuses a province | §19 §22 |

## Pages
- **Attractions (§7):** all 87 attraction pages (no exceptions; the 2 other folders are earlier redirect stubs) use `HeroPhotoGallery` from `[slug].astro`; old full-height hero, old gallery section and 42 obsolete CSS blocks removed. `heroLayout`/`heroSrcset` overrides in `attractionOverrides` are now unused.
- **Heroes (§8):** home, Tours and Food & Culture keep video heroes with static poster/image fallback; Food & Culture hero no longer fills the viewport. Destinations, Transport, Visa, Cultural detail heroes moved to the navy treatment. Legal pages have no decorative hero.
- **Contact (§9):** compact photo hero “Plan Your Trip to Afghanistan” + approved line; form directly below; smaller pills; duplicate identity/licence line removed (Terms/Privacy keep it inside the owner’s document).
- **Visa & Entry (§10):** “Visa & Entry Guide” + approved line; visible Kabul photo, navy overlay, shorter phone hero; intro moved into the overview; Important Notice and disclaimers unchanged; compact two-column process steps on phones. Broken `/tours/#custom-journeys` anchors now point to `/custom-requests/`.
- **Activities (§11):** hiking hero replaced by skiing (Bamyan); “Activities in Afghanistan” + approved line; specialist/Noshaq note moved below the hero; compact horizontal cards on phones.
- **Transportation (§12):** navy compact hero; six service cards are compact horizontal cards on phones with label, vehicle line and CTA kept.
- **Legal (§13):** Cancellation, Terms, Privacy: compact top, “Policy” label + H1, nothing floats over the text.
- **About (§14):** “Routes That Can Change” now uses the rockfall photo; snow photo rejected for this placement.
- **Cultural detail (§17):** “Pair the experience” has no 01/02 numbers; grouped compact link rows with 44px thumbnails where a matching food/place page exists (plain labels otherwise); shorter card titles via new `card_title` (detail-page titles and URLs unchanged). No internal-instruction copy remains in active content.
- **Food & Culture (§18):** two-column image-led phone grids (photo, regional label, name, 2-line description, link); horizontal cards under 360px; categories two-column. Sugarcane card uses a new crop of an existing photo (`card.webp`, whole stalks, no distortion). Watermelon stays image-free.
- **Province popups (§19):** static “Map reference” image removed from all 34 popups; “View on Map” closes the popup and focuses the national map on the province; actions: province page, View on Map, plan around this province. Phones: 168px photo, fits the viewport, internal scroll, reachable 44px close, body scroll lock with exact position restore, focus trap, Escape.
- **Balkh (§20):** Blue Mosque photo for the province (popup, map card, province hero, share image); previous photos rejected for `province:balkh`.
- **Safety (§23):** AI illustration kept for staging review, captioned “Illustrative image…”; not approved for production.

## Removed catalog records (§15)
Retired by owner and archived in `src/content/_inactive/retired-owner-20261129/` (images in `unpublished-assets/retired-owner-20261129/`):
- Paktika Livestock Markets & Kuchi Culture (`cultural-experiences/paktika-livestock-markets`)
- Sweet Streets of Mazar (restaurant record and food/dessert record)

Redirects (`data/retired_public_routes.json` → meta-refresh stubs; source-only `public/.htaccess` block synced; **production .htaccess not touched**):
| Old URL | New URL |
|---|---|
| `/cultural-experiences/paktika-livestock-markets/` | `/cultural-experiences/` |
| `/restaurants/sweet-streets-of-mazar/` | `/food-culture/#experiences` |
| `/food-culture/desserts/sweet-streets-of-mazar/` | `/food-culture/#dishes` |

Removed from listings, search, sitemap, structured data, BYOT/itinerary inputs and the Food & Culture “Kabobs, Sweets & Northern Hospitality” card. Unrelated Paktika, Mazar, sweets and livestock content and the Kuchi Nomadic Culture experience stay.
**Quotation desk:** not modified. The desk folders contain no reference to these slugs; if the desk ever imports cultural experiences or restaurants, exclude `paktika-livestock-markets` and `sweet-streets-of-mazar`.

## Photos (§14 §16 §18 §20 §21)
Replaced: Balkh province, Kuchi Nomadic Culture (tent and camels), Glassblowers of Herat (glassblower at the furnace),
About › Routes That Can Change (rockfall), Activities hero (skiing), generic Custom Tours card (horse riding),
Contact “Visas, Passes & Permits” card (office desk), Sugarcane card (new crop). Rejected placement associations recorded
by path + SHA-256: 7 (Balkh ×3, Kuchi ×2, Glassblowers ×1, About ×1); watermelon stays globally rejected.
Owner review sheet (HTML + PDF): every outstanding selection with current photo, alternatives, placement and repo paths.
44 oversized referenced photos (>700 KB) re-encoded (plus their 18 byte-identical unreferenced twins, kept identical so SHA-256 de-duplication still works) at quality 80, max 2000px, same format and file name (WebP stays WebP, the one JPEG stays JPEG): 82.7 MB → 17.4 MB. List: `docs/image-integration/compressed-20261129.json`.
Originals remain in Git history (commit 9eb870a0) and the previous release archive.

## Checks
`npm ci`, `npm run build` (Node 20), `audit:site` (0 errors), `audit:retired` (12 redirects verified),
`test:release`, `owner:venues`, `audit-images` (0 missing), `check-internal-links` (0 broken), `audit-content-slugs`,
`audit-inquiry-entrypoints`, `audit-tour-image-identity`, `validate-booking-data` (0 errors), tour sales funnel audit,
`npm run test:browser` (Playwright, mobile/tablet/desktop; the featured-booking test now follows the phone carousel).
Additional headless Playwright QA (Chromium + WebKit) at 320, 375, 390, 414, 430, 768, 820, 1024, 1180, 1280, 1440.
WebKit automation is not iPhone testing; real iPhone Safari testing has not been done.

Results (headless, local static server over `dist/`):
- Widths × engines: 30 representative pages × 11 widths × Chromium + WebKit = 660 checks, 0 issues
  (horizontal overflow, header logo/name/tagline vs Contact/Menu overlap, broken images, “Map reference”, retired names, JS errors).
- Every built page at 390 (Chromium) + every attraction at 1440: 383 page checks, 0 issues; 32 redirect stubs skipped.
  87/87 attraction pages use `HeroPhotoGallery`; 0 old heroes; 15 single-photo layouts; 0 duplicate tiles; 0 visible placeholders.
- Interactive (Chromium + WebKit at 320/390/768/1440): 104 checks, 0 failed — carousel buttons/arrow keys/no autoplay/80–85% width,
  menu Contact + WhatsApp hidden, 44px toggle, Balkh popup (Blue Mosque, no map image, fits viewport, close reachable, Escape,
  scroll restore), View on Map focuses the province, 4 airports / hotels disabled / borders and tracks off, progressive city labels,
  attraction lightbox, legal page without hero and with WhatsApp hidden, Contact hero and form position.
- Maps: national map at 390/1440 in both engines (34 provinces, 110 markers, 4 airports, mask, info card) and all 96 daily
  itinerary maps on 13 tour pages opened and initialised in both engines at both widths (384 map initialisations), 0 failures.
- Floating WhatsApp scan (scrolling 25 pages at 390 Chromium and 375 WebKit): 0 positions where it overlaps a link, button,
  field or map control.
- dist contains no localhost, 127.0.0.1, private-LAN or file:// references; external hosts are only wa.me, social links,
  YouTube, share.google and OpenStreetMap tiles/attribution.

## Not done / owner
- Real iPhone Safari check (address-bar expand/collapse, safe areas) — needs a device.
- Photo choices on the owner review sheet; Safety illustration approval before production.
- Production deploy, production .htaccess — not touched.
