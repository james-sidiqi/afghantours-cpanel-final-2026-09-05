# Build My Tour photo wishlist and private costing review

Stacked on PR #69 at 410060a61283f698b62af9b030bf5708281a6b01, on its own feature branch. PR #69 is unchanged. No merge or deployment. Dot handles any later staging/live work only after owner review.

## Implemented

- /custom-requests/ stays the builder. Trip length, adults/children, optional month/rooms, separate four-tier transport and accommodation controls, flight preference, breakfast included and all-meals/snacks/refreshments upgrade. Name/email/notes remain at the end. Contact Us source and navigation are untouched.
- Province-first browsing with separate horizontal photo rows for Attractions, Activities and Experiences. Native scrolling/snap, accessible Add/Selected buttons and keyboard controls, no autoplay. Visible Your picks supports removal; filters retain checked items. No province or wishlist is required.
- Catalog: 34 provinces, 92 attractions, 9 activities and 22 existing cultural/culinary experiences. All 123 photo URLs decode. Existing approved same-subject thumbnails are reused where available, with original photographs retained. No sitewide DiscoveryCard, map pins, website punch-list or catalog changes.
- The public estimate route always returns review and the browser performs no private cost computation. No old range registry or environment value can accidentally turn prices on in this version. No supplier costs, margins, private rates or proposed private totals enter the client bundle/catalog.
- Existing /tour-inquiry.php and its current inquiry writer handle the submission. Structured byot_plan preserves the complete wishlist/preferences plus readable notes. Validation uses the generated active catalog, optional inputs remain optional, and unknown/internal-money fields are rejected.
- One UUID per inquiry attempt. Under the writer’s existing lock, same key and same body returns the original record regardless of the ten-minute legacy fingerprint window; same key/different details returns 409; a new key creates a new inquiry. Other forms retain their existing behavior. No new store/database, login or MFA work.
- Builder notification and acknowledgment states are not_applicable and its delivery call is bypassed, including cached older builder requests. Failed storage returns 503 rather than claiming email-only success. No retry queue can later send these builder notifications. Contact Us mail routing is unchanged.
- Internal PHP quantity engine lives outside the webroot. It accepts private rules and an explicitly verified base worksheet, then calls the existing approved quotation calculator through an injected callable. No commercial-policy/fuel math is duplicated. Fixed customer lines bypass another markup and remain separate from their internal supplier costs.

## Private costing scope

The internal engine supports actual ski-day skier counts with specialist rounding per day; bike rental quantities and quote-only support; included activities and optional specialists; both horse durations with handler included; combined trek fixer/guide plus replacement lodging; unique required pass tourists and one fixed customer line; basic-or-better admission; shared kite/pottery sessions; per-participant sessions; included shop/culinary visits and quote-only private demonstrations/tastings. Missing rates/quantities, availability or base costs propagate review, not a partial trip price. Breakfast and departure-day hotel errors are guarded.

Only synthetic rate fixtures and a synthetic commercial callback are in this public branch. Real owner values and the side-by-side internal/guest review are separate private review artifacts, excluded from the public repo and staging ZIP. No real full-trip range is asserted: the earlier five-day pilot is provisional and cannot supply verified base costs. Mir Zaman’s box-camera rule has no active matching PR69 catalog entry/photo; its private rule is recorded as unbound rather than inventing a public entry.

## Verification and limits

PHP 8.3.37; 314-page Astro source build with unchanged assets hardlinked into local test output to avoid duplicate storage. Full post-processing/sitemap fixtures completed. Browser emulation at 320/390/768/1440: swiping, keyboard selection, persistence, summary removal, no page overflow/errors; every catalog photo decoded. Browser lost-response retry and two independent actual HTTP POSTs each retained one reference and one intact original record. Changed-key-body conflict and new-attempt behavior passed. The same atb_load_inquiries reader consumed by the existing Desk sees the complete record. No production code/configuration/data was copied from hosting.

Costing tests include all owner-requested cases plus missing-rate, unbound/location and departure-night safeguards. Existing regressions: 229 PHP booking-core checks, 14 inquiry guards, mail-writer suite (zero failures), JS booking core and policy suite passed. The initial policy check lacked copied static/sitemap fixtures; it was rerun after completing the normal static output, not reported as a product fix. CLI PHP has a local library-version warning on stderr; web display_errors is off and functional checks pass.

**Still unverified:** actual authenticated Desk open and separate SQL draft save. Its existing entry enforces MySQL/InnoDB and staff login/MFA. The isolated local PHP runtime lacks pdo_mysql and no matching isolated Desk SQL/auth environment was supplied. We did not substitute the earlier SQLite pilot or an email-only success. See DOT-DESK-CHECK.md for the exact acceptance check. This release does not change the Desk UI or claim automatic editable-workspace mapping.

The exact packaged bytes, source revision, before/after hashes, clean-extraction checks and checksum are recorded in the private delivery manifest/test results. Review does not authorize installation or prices.
