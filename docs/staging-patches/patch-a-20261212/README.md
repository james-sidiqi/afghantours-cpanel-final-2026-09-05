# Deployed website staging Patch A — review record

The owner reports the ten-file Patch A is deployed and verified on website staging. This commit records that exact supplied archive, checksum manifest and review instructions. It does not perform deployment, modify production or run a pre-upload check.

Archive SHA-256: `ec99ebf15044014199d1f63ebf7a88538cd8919722d041f313aad78b8bc47133`.
Baseline recorded in the release evidence: `247591906b547a3fdd1b6770e5885db74ce56fd3`.
Review-source reference: `54ff3cc5d8a1fe63487e55b4810a8762e223b5e0`.
Neither identifier is claimed to be the Git commit of this later assembled patch.

## Scope

Eight replacement HTML files, one added Policies index and one added hub CSS file. Hub card links/photos, Contact visa image, Park Star rating and Policies navigation are included. The tenth file is tours/index.html: the Winter Circuit listing uses the same public departure feed as its detail page and falls back to “Ask about dates” when there is no eligible future departure or the feed is unavailable. The original nine payload files were retained unchanged.

The baseline footer and shared CSS reference are preserved. The existing Privacy, Terms and Cancellation/Refund/Rescheduling pages are not payload files and were not changed. No Build Your Own Tour, indicative-pricing engine, Quote Desk, PHP, database, access configuration or production changes are included.

## Evidence and limits

Local archive verification previously confirmed the archive checksum/size, CRC, ten per-file hashes, original nine unchanged and the tours listing's expected-before hash against the recovered manifest-covered baseline. The owner reports seven local Winter Circuit logic tests passed and staging deployment/verification is complete; those hosted checks were not repeated in this thread.

This draft is an artifact/release record against release/consolidated-20261201, not a source-code integration or a production-ready merge. It intentionally leaves src/, dist/, workflows and deployment configuration unchanged. A future source-reconciliation change must retain the deployed patch behavior and be reviewed separately; merging this record alone does not reproduce it in an Astro build. No production deployment or merge is authorized.

The attached pre-upload instructions describe the historical package safeguards, not an instruction to rerun them or reupload the already deployed patch. The owner's latest instruction supersedes that earlier deployment step.
