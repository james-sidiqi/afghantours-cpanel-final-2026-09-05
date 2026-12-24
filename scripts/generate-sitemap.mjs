import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('dist');
const site = 'https://afghantours.com';

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(full));
    else out.push(full);
  }
  return out;
}

function isRedirectStub(html) {
  const sample = html.slice(0, 2500).toLowerCase();
  if (sample.includes('moved permanently')) return true;
  for (const [meta] of sample.matchAll(/<meta\b[^>]*>/g)) {
    if (!/\bname\s*=\s*["']robots["']/.test(meta)) continue;
    const directives = meta.match(/\bcontent\s*=\s*["']([^"']*)["']/)?.[1] || '';
    if (directives.split(/[\s,]+/).includes('noindex')) return true;
  }
  if (/http-equiv=["']refresh["']/i.test(sample) && /location\.replace\(/i.test(sample)) return true;
  if (sample.includes('redirecting to:') && sample.includes('http-equiv="refresh"')) return true;
  return false;
}

const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const files = await walk(root);
const urls = [];
let skipped = 0;
for (const file of files) {
  if (!file.endsWith('.html')) continue;
  const relative = path.relative(root, file).split(path.sep).join('/');
  if (relative === '404.html' || relative.startsWith('_')) continue;
  if (relative.includes('/_inactive/')) continue;

  const html = await readFile(file, 'utf8');
  if (isRedirectStub(html)) {
    skipped += 1;
    continue;
  }

  let pathname;
  if (relative === 'index.html') pathname = '/';
  else if (relative.endsWith('/index.html')) pathname = '/' + relative.slice(0, -'index.html'.length);
  else pathname = '/' + relative.replace(/\.html$/, '/');

  // No <lastmod>: a build-time/mtime date made the tracked dist/ drift every day (CI red on later dates).
  // Omitting it is valid per sitemaps.org and keeps the output deterministic.
  urls.push({ loc: `${site}${pathname}` });
}
urls.sort((a, b) => a.loc.localeCompare(b.loc));
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u.loc)}</loc></url>`).join('\n')}\n</urlset>\n`;
await writeFile(path.join(root, 'sitemap.xml'), xml, 'utf8');
console.log(`Generated sitemap.xml with ${urls.length} URLs (skipped ${skipped} redirect/noindex stubs)`);
