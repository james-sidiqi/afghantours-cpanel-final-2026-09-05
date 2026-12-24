import fs from 'node:fs';
import crypto from 'node:crypto';
const extensions = /\.(webp|png|jpg|jpeg|avif|gif|svg|mp4|webm)$/i;
const allowed=JSON.parse(fs.readFileSync('src/data/publicAssetDuplicateExceptions.json','utf8'));
const sizes=new Map(),groups=new Map();
function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=dir+'/'+e.name;if(e.isDirectory())scan(f);else if(e.isFile()&&extensions.test(f)){const size=fs.statSync(f).size;if(!sizes.has(size))sizes.set(size,[]);sizes.get(size).push(f);}}}
scan('public');
for(const paths of sizes.values())if(paths.length>1)for(const f of paths){const h=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');if(!groups.has(h))groups.set(h,[]);groups.get(h).push(f);}
for(const [h,paths] of groups)if(paths.length>1){const known=new Set(allowed[h]||[]);const added=paths.filter(p=>!known.has(p));if(added.length)throw Error('Unapproved duplicate public media: '+added.join(', ')+'; reuse the canonical file instead.');}
console.log('Public duplicate guard: existing review exceptions only');
