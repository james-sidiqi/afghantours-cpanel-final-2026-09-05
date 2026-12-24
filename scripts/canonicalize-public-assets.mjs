import { createHash } from "node:crypto";
import fs from 'node:fs';
import path from 'node:path';
import { prepareReleasePhotos } from './prepare-release-photos.mjs';
const aliases = JSON.parse(fs.readFileSync('src/data/assetAliases.json','utf8'));
const release = JSON.parse(fs.readFileSync('src/data/releaseAssetAliases.json','utf8'));
const combined = {...aliases,...release};
const resolve = p => { const seen=new Set(); while(combined[p]){if(seen.has(p))throw Error('Asset alias cycle: '+p);seen.add(p);p=combined[p];}return p; };
const mapping = Object.fromEntries(Object.keys(combined).map(p=>[p,resolve(p)]));
for (const [oldPath, dest] of Object.entries(aliases)) {
  if (oldPath.startsWith('/maplibre-explorer/')) mapping['.' + oldPath.slice('/maplibre-explorer'.length)] = resolve(dest);
  if (fs.existsSync('public' + oldPath)) throw Error('Duplicate asset restored: '+oldPath);
  if (!fs.existsSync('public' + dest)) throw Error('Canonical asset missing: '+dest);
}
for(const [oldPath,dest] of Object.entries(release)){
  const x='public'+oldPath,y='public'+dest;
  if(!fs.existsSync(x)||!fs.existsSync(y)||!fs.readFileSync(x).equals(fs.readFileSync(y))) throw Error('Release alias bytes changed: '+oldPath);
  if(oldPath.startsWith('/maplibre-explorer/'))mapping['.'+oldPath.slice('/maplibre-explorer'.length)]=resolve(dest);
}
for(const p of Object.keys(combined))mapping[p.slice(1)]=resolve(p).slice(1);
const quote = s => [...s].map(c => [92,94,36,46,42,43,63,40,41,91,93,123,125,124].includes(c.charCodeAt(0)) ? String.fromCharCode(92)+c : c).join('');
let pattern = new RegExp(Object.keys(mapping).sort((a,b)=>b.length-a.length).map(quote).join('|'),'g');
let changed=0;
function walk(dir) { for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
  const f=path.join(dir,e.name); if(e.isDirectory()) walk(f); else if(e.isFile() && /\.(html|css|js|json)$/i.test(f) && e.name!=='maplibre-gl.js') {
    const s=fs.readFileSync(f,'utf8'); const next=s.replace(pattern,k=>mapping[k]);
    if(s!==next){fs.writeFileSync(f,next);changed++;}
  }
}}
walk('dist');
let freed=0;
for(const [oldPath,dest] of Object.entries(release)){
  const x='dist'+oldPath,y='dist'+resolve(dest);
  if(!fs.existsSync(x)||!fs.existsSync(y)||!fs.readFileSync(x).equals(fs.readFileSync(y)))throw Error('Release asset mismatch: '+oldPath);
  freed+=fs.statSync(x).size;fs.unlinkSync(x);
}
console.log('Release-only canonical files:',Object.keys(release).length,'bytes saved:',freed);
console.log('Canonical asset aliases:',Object.keys(aliases).length,'rewritten files:',changed);

// Rewrite after the byte-identical copies are removed so all references converge.
const photos = await prepareReleasePhotos();
for (const key of Object.keys(mapping)) delete mapping[key];
for (const [src, dest] of Object.entries(photos)) {
  mapping[src] = dest;
  mapping[src.slice(1)] = dest.slice(1);
}
if (Object.keys(mapping).length) {
  pattern = new RegExp(Object.keys(mapping).map(quote).join('|'), 'g');
  walk('dist');
  for (const src of Object.keys(photos)) fs.unlinkSync('dist' + src);
}
console.log('Legacy photos converted to WebP:', Object.keys(photos).length);

// Hash the final, alias-rewritten bytes. The explorer is also used as an iframe.
const explorer = 'dist/maplibre-explorer/index.html';
const mapVersion = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,16);
let markup = fs.readFileSync(explorer, 'utf8');
for (const file of ['catalog.js','activities.js','experiences.js','review.js','review.css']) {
  const url = './' + file;
  const attr = new RegExp('"' + quote(url) + '(?:[?][^"]*)?"', 'g');
  if (!markup.match(attr)) throw Error('Missing map dependency: ' + file);
  markup = markup.replace(attr, '"' + url + '?v=' + mapVersion(path.join(path.dirname(explorer),file)) + '"');
}
fs.writeFileSync(explorer, markup);
