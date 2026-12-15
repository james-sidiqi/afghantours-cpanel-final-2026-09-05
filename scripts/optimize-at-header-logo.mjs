// Resize the existing approved graphic only; never replace or overwrite its master.
import sharp from 'sharp';import fs from 'node:fs';import crypto from 'node:crypto';
const master='public/assets/images/logo/header-logo.webp',hash=()=>crypto.createHash('sha256').update(fs.readFileSync(master)).digest('hex'),original=hash(),derivatives=[];
for(const width of [120,240]){const file=master.replace('.webp',`-${width}.webp`);await sharp(master).resize({width,withoutEnlargement:true}).webp({quality:90,effort:6}).toFile(file);derivatives.push({path:file,width,bytes:fs.statSync(file).size})}
if(hash()!==original)throw Error('Logo master changed');fs.writeFileSync('docs/at-punch-list/header-logo-derivatives.json',JSON.stringify({source:master,source_sha256:original,original_bytes:fs.statSync(master).size,method:'Proportional non-generative Sharp resize, WebP q90; unchanged artwork/master',derivatives},null,2)+'\n');
