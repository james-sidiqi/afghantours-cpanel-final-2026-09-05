# Patch A — ten-file staging review
Supersedes the nine-file package. Nine existing payload files are unchanged. Added one replacement: tours/index.html, scoped to the Winter Circuit next-departure label. No PHP, database, access settings, or version marker changes. No upload or deployment authorized.

Before a separately approved staging upload: match the hosted release marker and all eight replacement hashes in PATCH-A-TEN-FILE-MANIFEST.json. Both added paths (CSS and Policies index) must still be absent. Back up those eight existing files and permissions outside the public root and verify the backup. Check the archive checksum; extract in a separate review directory before applying the staged overlay. If a baseline differs, stop. Preserve webroot protections.

On staged mobile Safari: compare the Winter Circuit listing and detail with the same live feed; if unavailable, the listing should say Ask about dates and still link to its itinerary. Check the Policies link and its three destinations; review affected hub, Contact and hotel pages. Test inquiries only if separately approved. If rollback is needed, restore all eight backed-up files including tours/index.html. Remove or move out only the two new patch files if still unchanged and safe to do so. Do not overwrite later work.

Production requires separate approval. Old nine-file manifest and verifier cannot be used for the ten-file package.
