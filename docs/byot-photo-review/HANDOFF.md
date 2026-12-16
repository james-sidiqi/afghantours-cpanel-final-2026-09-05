# Dot handoff — owner approval required before deployment

No cPanel upload, merge or deployment has been performed. Public prices and Build My Tour outbound email stay off. Preview and private pricing review need no cPanel access.

## Baseline reconciliation

PR #69 head is 410060a61283f698b62af9b030bf5708281a6b01; its source handoff replaces only the custom-request builder and an estimate route. The known website punch-list follow-up at 51990811a294de4a8a3578d40bcacd9b310c0eca does not change this form or intake. This follow-up never uploads a full site build or rolls back punch-list/card work. The actual hosted release marker and affected files were not accessed: compare them to manifest hashes before overwriting; stop on any mismatch. Source agreement is not proof of hosted agreement.

## File Manager installation, only after owner review

1. Download the named tested ZIP and manifest; verify full SHA-256. Do not use GitHub’s source archive. Review the exact changed-path list. Make a recoverable backup of the actual affected staging files privately outside every webroot; preserve data, config, sessions, MFA, booking information and existing inquiry files.
2. Verify PHP 8.3+ with JSON, filter and mbstring, file locking, and the existing writable private inquiry store. Verify the existing Desk reads that same isolated store and uses its own isolated SQL backend. Do not copy production intake/configuration/customer records or attach to production storage. Stop if isolation cannot be established. Verify email is off in the test environment before any request.
3. Extract the ZIP outside every webroot. Copy only public/ payload paths into the confirmed website root. Install private/byot/byot-costing.php outside every webroot (directory 0700/file 0600 when compatible with the PHP account). It has no public endpoint, configuration, store or rates; the public estimator never loads it. Actual rate rules and verified base costs are not shipped or activated.
4. Upload approved photo/hashed assets, data/byot-options.json and the new booking/lib/byot-plan.php first. Compare existing asset hashes; an absent or identical restoration asset is allowed, a differing existing asset is a stop. Existing PHP handler/writer hashes must match the recorded baseline. Replace the two existing intake PHP files and review-only estimate route as a coordinated set; replace custom-requests/index.html last. Normal public dirs/files are 0755/0644; preserve host ownership. No .htaccess, robots, version marker, database, manage, login or MFA changes. No Terminal, SSH, cron, web installer or Node runtime is needed.
5. Keep the old private selling-range registry inactive; this version ignores it and returns review. Do not upload private review/rate files into a document root. No public range is enabled by this package.
6. Run the phone/browser and actual-Desk check below with synthetic details. Do not claim authenticated draft save until DOT-DESK-CHECK.md passes. Owner approval is needed before any further activation or live rollout.

## Rollback

Preserve all newly created inquiries and existing private data. Confirm the affected files have not acquired later edits. Restore only the verified pre-update HTML, PHP and referenced assets from the actual staging backup as a coordinated set. Never restore or replace inquiry JSONL/sequence/status files, SQL records, credentials, sessions or MFA. Keep prices off: retain the review-only estimate endpoint until the prior private range binding is verified inactive. Confirm test email remains disabled before restoring an older intake writer. Remove only new helper/library files if they are no longer referenced; leave unreferenced content-hashed assets in place rather than deleting shared files. Do not use a fresh synthetic data store as rollback.

## Reproduce locally

Use the repository lockfile, normal Astro build and existing static post-processing. Build uses Node locally only. PHP 8.3 and Chromium are test dependencies. Run tests/byot/costing.php with PHP. For the actual HTTP tests, create a fresh private fixture with TEST-ONLY-SYNTHETIC containing exactly `BYOT isolated synthetic fixture`, a fresh booking directory and a mail-disabled synthetic config. Set BYOT_TEST_URL to a loopback URL, BYOT_TEST_PRIVATE/BYOT_TEST_DOCROOT/BYOT_TEST_EVIDENCE and BYOT_TEST_PHP. Run tests/byot/intake.py and tests/byot/browser.cjs. These automated tests deliberately refuse non-local targets or an unmarked store. Do not run them against hosted/customer data.
