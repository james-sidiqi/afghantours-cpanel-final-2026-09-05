import fs from 'node:fs';import crypto from 'node:crypto';
const registry=JSON.parse(fs.readFileSync('src/data/owner-photo-locks-20261201.json','utf8'));
const errors=[];for(const [file,item] of Object.entries(registry.assets)){if(item.status==='omit'){if(fs.existsSync(file))errors.push('Omitted asset restored: '+file);continue;}if(!fs.existsSync(file)){errors.push('Missing approved asset: '+file);continue;}const hash=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');if(hash!==item.sha256)errors.push('Approved asset changed: '+file);}if(errors.length){console.error(errors.join('\n'));process.exit(1);}console.log('Owner photo locks verified: '+Object.keys(registry.assets).length);

// Owner-rejected photographs must not be published under renamed paths.
const rejected = JSON.parse(fs.readFileSync('src/data/imageRejections.json','utf8')).global.filter(r => r.block_public_asset && r.sha256 && r.size_bytes);
const bySize = new Map(); for (const r of rejected) { if (!bySize.has(r.size_bytes)) bySize.set(r.size_bytes,new Set()); bySize.get(r.size_bytes).add(r.sha256); }
function checkRejected(dir) { for (const e of fs.readdirSync(dir,{withFileTypes:true})) { const f=dir+'/'+e.name; if(e.isDirectory()) checkRejected(f); else if(e.isFile()){const match=bySize.get(fs.statSync(f).size); if(match && match.has(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'))) throw new Error('Owner-rejected photograph restored: '+f); } } }
if(bySize.size) checkRejected('public');
