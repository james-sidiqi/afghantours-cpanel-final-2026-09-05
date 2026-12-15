# PR #68 focused map and Food & Culture follow-up

Baseline: PR #68 at 91482d24e0047dad23b356f0ea490942994ef311. This branch changes only the focused follow-up; PR #68 itself is not modified. No deployment or hosted access.

## Corrections and evidence

- MAZA (Mazar-e-Sharif International Airport): both source catalog copies referenced the non-published /hubs/mazar-e-sharif-city/. They now use the existing /hubs/mazar-e-sharif/. Click-through from the card opens “Mazar-e-Sharif Travel Hub” at 390 and 768 px.
- Broken marker near Old Balkh: BAL-PARSA, Green Mosque (Khwaja Abu Nasr Parsa). Its named SVG did not exist. Both catalog copies now reference the existing approved mosque SVG BAL-001.svg. The real marker renders and decodes on the local map; no coordinates or category changes.
- Food on the Journey: recovered the shared-meal photo from the existing source history (present before 54ff3cc). The same full-size and responsive WebPs are shown beside the owner-quoted heading, with an uncropped landscape image above the text on phones. No stock or AI replacement.
- Aush, Bodana, Qabeli Palaw, Chapli Kabob, Kunar trout, Chicken Korma, Mantu, Naan, Qurmay Qachaloo, Banjan Sia, Shor Nakhut and Dopiaza: explicitly select their existing matched thumb.webp files; add a normal thumbnail fallback. Package these assets even when unchanged in Git, so a missing hosted file is actually restored.
- Afghan Kabob, Rosh and Shor Chai: separately verified their existing source overrides and matching WebPs. Include all three in the restoration payload. No named photo remains missing in the checked source. Hosted missing-file state was not inspected.
- Sheer Chai: existing photograph retained; focal point 50% 35% keeps the whole cup prominent in the actual card, verified by screenshot. No new crop asset or photo substitution.
- Chicken Kabuli, Ouzi, Gardens of Logar and standalone Badghis pistachio entry were already inactive in PR #68 source. They remain inactive after rebuild; Qabeli Palaw remains. Remove the stale Chicken Kabuli slug mapping. Legacy Chicken Kabuli/Ouzi URLs lead to Qabeli Palaw; Logar's old URL leads to Fresh Afghan Apples. Badghis's existing redirect leads to Pistachios.
- Logar added to the Fresh Afghan Apples card and document using the existing retired Logar content's subject information. Badghis content was already consolidated in Pistachios and is preserved.
- Bare-tree photograph removed from the Pistachios gallery; global existing rejection helper blocks it and byte-identical aliases from public placements. Original file is retained for recovery, not deleted; its direct asset URL may still exist. No other public page loses a required image or gains a broken URL.

## Validation

Both the exact baseline source and final candidate build 314 pages with the existing Astro/Tailwind stack. Disk constraints required publicDir to point to an empty build-copy directory; unchanged public files were served from their exact Git bytes rather than duplicating hundreds of MB into dist. Existing clean-static-build and photo-credit post-processing ran on both builds. This is a static generation check plus a targeted release check, not a full npm/booking/PHP regression claim. Initial local build setup failures (unsupported publicDir=false, alternate output dependency lookup and temporary disk exhaustion) were corrected; none was represented as a passing build.

Passed: owner-approved image check (92 approved/final, 10 proposed, 5 pending registry rows), all 68 owner-photo locks, source diff whitespace check. Final Chromium viewport emulation at 390 and 768 px: all 15 named images decode, correct meal image, cup focal point, no horizontal overflow or page JavaScript exceptions, airport link click, actual Parsa SVG marker, inactive catalog entries absent, and all five legacy routes reach valid destinations. See tests.json and labeled before/after screenshots. No Safari/real-device or hosted testing claim.

A same-source baseline/candidate output comparison found only eight generated files changed. All public asset bytes remain unchanged; catalog semantic changes are only the two airport URLs and two mosque icon references. No source policy, pricing, BYOT, Desk, authentication, database or hosting configuration changes. Map tile/provider availability remains independent of these fixes.

## Reproduce

Use the repository lockfile and normal npm build on a machine with adequate disk space. Run `AT_REVIEW_URL=http://127.0.0.1:3001 AT_EVIDENCE_DIR=/tmp/pr68-map-food-check node scripts/verify-pr68-map-food-followup.cjs` against the built static site with public assets available. Chromium is required. This performs no form submission, email or database work.

## Grokbot staging handoff

No staging is authorized by this package. After owner review, verify the exact package checksum and manifest. This is an incremental follow-up to PR #68, not a full website or replacement for its original candidate.zip/rollback.zip. Compare affected existing files to the recorded baseline hashes; stop on mismatches. Asset restoration entries may be absent or already match their recorded hash; stop if an existing file has different bytes. Back up actual staging files privately first. Copy only candidate.zip entries into the confirmed website staging root. No deletions, .htaccess/robots/version/PHP/private/booking/manage/database upload or hosting changes.

Rollback: restore affected files from the verified staging backup. The supplied local rollback ZIP contains this source baseline's old affected files and the old CSS dependency, not a confirmed hosted backup. Leave new unreferenced generated CSS and restored approved assets in place. Preserve all server-managed files and customer/Desk/BYOT data. Stop if later edits have appeared. No production action.
