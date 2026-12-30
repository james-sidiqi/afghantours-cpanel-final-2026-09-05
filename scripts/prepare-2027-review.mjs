import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const target = 'public/assets/images/2027-review';
const enabled = process.env.AFGHANTOURS_2027_REVIEW === '1';
// The directory is generated from owner-supplied review files, not committed.
// Never let review-only files enter a normal production build.
if (fs.existsSync(target)) fs.rmSync(target,{recursive:true});
if (!enabled) process.exit(0);
const input = process.env.AFGHANTOURS_2027_PHOTO_DIR;
if (!input) throw Error('Review build requires AFGHANTOURS_2027_PHOTO_DIR');
const p = JSON.parse(fs.readFileSync('data/2027-tour-review.json','utf8'));
for (const [file, expected] of Object.entries(p.canonical_review_photo_hashes || {})) {
  if (!file.startsWith('/assets/images/') || file.includes('..')) throw Error('Invalid canonical review photo path');
  const digest = crypto.createHash('sha256').update(fs.readFileSync('public'+file)).digest('hex');
  if (digest !== expected || p.excluded_sha256.includes(digest)) throw Error('Canonical photo hash mismatch: '+file);
}
fs.mkdirSync(target,{recursive:true});
for (const [file, expected] of Object.entries(p.photo_hashes)) {
  if (path.basename(file) !== file || !file.endsWith('.webp')) throw Error('Invalid photo path');
  const bytes = fs.readFileSync(path.join(input,file));
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  if (digest !== expected || p.excluded_sha256.includes(digest)) throw Error('Photo hash mismatch: '+file);
  fs.writeFileSync(path.join(target,file),bytes);
}
console.log('Verified private review photos: '+Object.keys(p.photo_hashes).length);
