import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import crypto from 'node:crypto';import {chromium} from 'playwright';
const dist=path.resolve('dist'),sprite='/assets/images/icons/rooming/owner-overnight-icons.webp',review=process.argv.includes('--review');
const receipt=JSON.parse(fs.readFileSync('docs/rooming-owner-icon-artwork-20261231.json','utf8'));
assert.equal(crypto.createHash('sha256').update(fs.readFileSync('public'+sprite)).digest('hex'),receipt.asset_sha256);
assert.equal(crypto.createHash('sha256').update(fs.readFileSync('dist'+sprite)).digest('hex'),receipt.asset_sha256);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{let f=path.resolve(dist,'.'+decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(dist+path.sep)&&f!==dist){res.writeHead(403);return res.end();}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1600}});
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:1600});
  await page.goto(url+'/experiences/',{waitUntil:'domcontentloaded'});
  const positions=await page.locator('.experience-card .card-photo img').evaluateAll(es=>es.map(e=>({id:e.closest('article').id,position:getComputedStyle(e).objectPosition,fit:getComputedStyle(e).objectFit,inline:e.getAttribute('style')})));
  assert.equal(positions.find(p=>p.id==='cultural').position,'50% 10%');
  assert(positions.filter(p=>p.id!=='cultural').every(p=>p.inline===null&&p.fit==='cover'));assert(positions.every(p=>p.fit==='cover'));
  console.log(width,'Cultural image is the only adjusted crop');
  await page.goto(url+'/hotels/',{waitUntil:'domcontentloaded'});
  const guide=page.locator('#rooming-guide');assert(await guide.isVisible());
  for(const [type,count] of [['single',1],['twin',2],['triple',3],['quad',4]]){
   const el=guide.locator('[data-room-type="'+type+'"] [data-room-icon] > svg');
   assert.equal(await el.count(),count);
   const attrs=await el.evaluateAll(es=>es.map(e=>{const b=e.getBoundingClientRect(),o=e.parentElement.getBoundingClientRect();return {w:e.getAttribute('width'),h:e.getAttribute('height'),view:e.getAttribute('viewBox'),href:e.querySelector('image').getAttribute('href'),fits:getComputedStyle(e).overflow==='hidden'}}));
   assert(attrs.every(a=>a.w==='24'&&a.h==='56'&&a.view==='70 66 177 309'&&a.href===sprite&&a.fits), JSON.stringify({type,width,attrs}));
  }
  const sizes=await guide.locator('.room-guide__size-card').evaluateAll(es=>es.map(e=>({k:e.dataset.bedSize,w:Number(e.querySelector('[data-room-icon] > svg').getAttribute('width'))})));
  assert.deepEqual(sizes.map(x=>x.w),[24,35,40,48]);
  assert.equal(await guide.locator('[data-room-type="floor"] [data-room-icon] image').count(),0);
  assert.equal(await guide.locator('[data-room-type="sleepingBag"] [data-room-icon="sleeping-bag"] image').count(),1);
  assert.equal(await guide.locator('[data-room-type="tent"] [data-room-icon="tent"] image').count(),1);
  assert((await page.request.get(url+sprite)).ok());
  assert((await guide.textContent()).includes('not standard city-hotel rooms'));
  console.log(width,'Identical single-bed icon sizing, distinct shared-bed sizes, Toshak and specialist camping icons verified');
  if(width===1440&&process.env.AT_SCREENSHOTS_DIR){
   const grid=guide.locator('.room-guide__grid').first();
   await grid.scrollIntoViewIfNeeded();await page.waitForTimeout(500);
   await grid.screenshot({path:path.join(process.env.AT_SCREENSHOTS_DIR,'Room-configuration-icons-preview.png')});
   const camping=guide.locator('.room-guide__expedition');
   await camping.scrollIntoViewIfNeeded();await page.waitForTimeout(500);
   await camping.screenshot({path:path.join(process.env.AT_SCREENSHOTS_DIR,'Expedition-overnight-icons-preview.png')});
  }
  await page.goto(url+(review?'/tours/2027-review/weekend-in-kabul/':'/tours/weekend-in-kabul/'),{waitUntil:'domcontentloaded'});
  const tour=page.locator('#tour-room-arrangements');
  assert.equal(await tour.locator('[data-room-type]').count(),2);
  assert.equal(await tour.locator('[data-room-type="twin"] [data-room-icon] image').count(),2);
  assert.equal(await tour.locator('[data-room-type="double"] [data-room-icon] image').count(),1);
  assert.equal(await tour.locator('[data-room-icon="tent"],[data-room-icon="sleeping-bag"]').count(),0);
  console.log(width,'Standard scheduled tour retains only twin/double accommodation');
 }
 console.log('Accommodation artwork and targeted photo crop tests passed.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
