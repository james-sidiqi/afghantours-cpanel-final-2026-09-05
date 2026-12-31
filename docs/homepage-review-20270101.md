# 2027-01-01 homepage review remediation
Baseline: feat/2027-tour-program-r12 at 62988adddeb9f2b3f14e907d0a0a114a37ca4936.
The 31 December protected staging overlay has homepage SHA-256
0a8e2216764c0832628249640b348308337f6fd4e1dcf17473ae24bc54c71674.
Its exact reported card and review strings match the source baseline.
da77abaf is an older December 30 source checkpoint, not the latest overlay.
This change does not authorize production or approval of pending 2027 commercial terms.

* Present neutral, traveler-facing copy in the compact protected homepage preview.
  Dedicated protected review pages retain internal labeling and remain noindex.
  Normal builds retain their explicit review-mode exclusion; the normal-build test
  asserts both no review paths and no internal review labels on catalog entry pages.
* Credentials yield to the existing floating WhatsApp collision handler on mobile.
  The smallest mobile heading uses a smaller font, keeping Afghanistan intact.
* Darken mobile hero for readable gold tagline without changing wording.
* Weekend in Kabul remains three days/two nights, with sightseeing on days 1–2
  as arrival permits and departure on day 3. No dates or prices changed.
* Homepage map's independent grid now uses compact fit padding (not the
  standalone map's overlaid-controls padding). Both SVG fallback and MapLibre
  retain all places. Main roads load only when requested in the homepage map;
  standalone default behavior is unchanged. Existing map layer controls remain.
* Reduce the 2,677,321-byte 1280x720 hero video to 722,797 bytes (H.264 960x540
  from the same original footage). Phones and reduced-motion users use the
  existing still hero, with no video request. Desktop attaches video after load.
* Use pre-existing proportional 120/240px approved logo derivatives for page
  and embedded map UI; preserve the 1024px master artwork and metadata.

Test entry points: standard 2027 normal/review regression checks, plus
scripts/test-homepage-review.mjs with protected staging build served locally.
The responsive browser checks emulate viewports; physical iPhone/iPad verification
is still required before release. Stage-only deployment will require authenticated
hosting access and verification; never deploy review artifacts to production.
