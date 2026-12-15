// Non-generative resizing only. Preserve the approved master and its SHA lock.
import sharp from 'sharp';
import fs from 'node:fs';
import crypto from 'node:crypto';
const file='public/assets/images/return-journeys/diaspora/afghan-diaspora-heritage.webp';
const hash=()=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const original=hash(),report=[];
for(const width of [640,960]){
 const out=file.replace('.webp',`-${width}.webp`);
 await sharp(file).resize({width,withoutEnlargement:true}).webp({quality:88,effort:6}).toFile(out);
 report.push({path:out,width,bytes:fs.statSync(out).size,source:file,source_sha256:original});
}
if(hash()!==original)throw Error('Approved master changed');
fs.writeFileSync('docs/at-punch-list/responsive-image-derivatives.json',JSON.stringify({method:'Sharp non-generative, proportional resize, WebP q88; source preserved',original_bytes:fs.statSync(file).size,original_sha256:original,derivatives:report},null,2));
