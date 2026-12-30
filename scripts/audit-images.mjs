import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const files = [];
function walk(dir){ if(!fs.existsSync(dir)) return; for(const f of fs.readdirSync(dir)){ const p=path.join(dir,f); const st=fs.statSync(p); if(st.isDirectory()) { if(!['_inactive','node_modules','.git'].includes(f)) walk(p); } else if(/\.(astro|ts|js|md|csv)$/i.test(p)) files.push(p); }}
walk(path.join(root,'src')); walk(path.join(root,'data'));
const refs = new Map();
const re = /\/assets\/images\/[^\s"'`)},\]]+/g;
const history = new Set(['data/entity-gallery-migration.csv','data/editorial-image-pool.csv','src/data/photoCredits.ts']);
for(const f of files){ if(history.has(path.relative(root,f))) continue; const txt=fs.readFileSync(f,'utf8').replace(/^gallery_exclude:[ \t]*\n(?:[ \t]+[^\n]*(?:\n|$))*/gm,''); for(const m of txt.matchAll(re)){ let ref=m[0].replace(/[.,;]+$/,''); if(ref.includes(';')) ref=ref.split(';')[0]; if(ref.includes('${')) continue; if(!refs.has(ref)) refs.set(ref,[]); refs.get(ref).push(path.relative(root,f)); }}
const aliases = {};
for (const file of ['assetAliases.json', 'releaseAssetAliases.json']) {
  const registry = JSON.parse(fs.readFileSync(path.join(root,'src/data',file), 'utf8'));
  for (const [key, value] of Object.entries(registry)) {
    if (Object.hasOwn(aliases, key)) throw Error('Duplicate asset alias: ' + key);
    aliases[key] = value;
    if (!refs.has(key)) refs.set(key,[file]);
  }
}
const missing = [];
const reviewManifest=path.join(root,"data/2027-tour-review.json");
const reviewAssets=new Set(fs.existsSync(reviewManifest)?Object.keys(JSON.parse(fs.readFileSync(reviewManifest,"utf8")).photo_hashes||{}).map(n=>"/assets/images/2027-review/"+n):[]);
const reviewEnabled=process.env.AFGHANTOURS_2027_REVIEW==="1";
for (const [ref, from] of refs) {
  let dest = ref;
  const seen = new Set();
  while (Object.hasOwn(aliases, dest)) {
    if (seen.has(dest)) throw Error('Asset alias cycle: ' + dest);
    seen.add(dest);
    dest = aliases[dest];
  }
  const full = path.join(root, 'public', dest);
  if (!reviewEnabled && reviewAssets.has(dest) && !fs.existsSync(full)) continue;
  if (!dest.startsWith('/') || dest.split('/').includes('..') || !fs.existsSync(full) ||
      !(!path.extname(dest) ? fs.statSync(full).isDirectory() : fs.statSync(full).isFile())) {
    missing.push({ref, dest, from:[...new Set(from)]});
  }
}
console.log(JSON.stringify({total_refs:refs.size, missing_count:missing.length, missing}, null, 2));
