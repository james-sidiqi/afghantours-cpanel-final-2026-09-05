import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {chromium} from 'playwright';
const dir=path.resolve('dist'),review=process.argv.includes('--review');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{let f=path.resolve(dir,'.'+decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(dir+path.sep)&&f!==dir){res.writeHead(403);return res.end();}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const root='http://127.0.0.1:'+server.address().port;let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1600}});
 const capture=async(element,filename)=>{
  await element.scrollIntoViewIfNeeded();
  await element.locator('img').evaluateAll(async es=>{es.forEach(e=>{e.loading='eager';e.decoding='sync';});await Promise.all(es.map(e=>e.decode()));});
  for(const img of await element.locator('img').all()) await img.scrollIntoViewIfNeeded();
  await element.scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await element.screenshot({path:path.join(process.env.AT_SCREENSHOTS_DIR,filename),animations:'disabled'});
 };

 for(const [width,cols] of [[1440,4],[900,2],[390,1]]){
  await page.setViewportSize({width,height:1600});
  await page.goto(root+'/safety/',{waitUntil:'domcontentloaded'});
  const grid=page.locator('.policy-grid--safety');
  assert.equal(await grid.locator('article').count(),8);
  assert.equal(await grid.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),cols);
  await grid.locator('img').evaluateAll(es=>es.forEach(e=>e.loading='eager'));
  await page.waitForFunction(()=>[...document.querySelectorAll('.policy-grid--safety img')].every(e=>e.complete&&e.naturalWidth>0));
  const pictures=await grid.locator('img').evaluateAll(es=>es.map(e=>[e.getAttribute('src'),e.alt,e.getBoundingClientRect().height]));
  assert.equal(new Set(pictures.map(p=>p[0])).size,8);assert(pictures.every(p=>p[1]));
  assert(pictures[3][0].includes('visa-entry/hero.webp'));assert(pictures[5][0].includes('from-the-road-documenting-afghanistan'));assert(pictures[7][0].includes('citadel-walk-with-guides'));
  assert(Math.max(...pictures.map(p=>p[2]))-Math.min(...pictures.map(p=>p[2]))<2);
  const copy=await grid.textContent();assert(copy.includes('costs are included in your tour package'));assert(copy.includes('not mandatory'));assert(copy.includes('no itinerary can guarantee safety'));
  console.log(width,'Safety:',cols,'columns, 8 loaded and matched photo cards');
  if(width===1440&&process.env.AT_SCREENSHOTS_DIR)await capture(grid,'Safety-card-grid-preview.png');
  await page.goto(root+'/visa-entry/',{waitUntil:'domcontentloaded'});
  const steps=page.locator('#journey-document-examples');const icons=steps.locator('.at-visa-step__label');
  assert.equal(await icons.count(),3);assert.equal(await steps.locator('figure img[data-lightbox]').count(),3);
  const details=await icons.evaluateAll(es=>es.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,background:getComputedStyle(e).backgroundColor,radius:getComputedStyle(e).borderRadius,shape:e.firstElementChild.tagName.toLowerCase()})));
  assert(details.every(d=>d.w===64&&d.h===64&&d.background==='rgb(241, 230, 206)'&&d.radius==='16px'));assert.deepEqual(details.map(e=>e.shape),['img','svg','img']);
  console.log(width,'Visa: consistent cream illustrated badges; sample-photo controls retained');
  if(width===1440&&process.env.AT_SCREENSHOTS_DIR)await capture(steps,'Visa-illustration-preview.png');
  await page.goto(root+'/tours/',{waitUntil:'domcontentloaded'});
  const banners=page.locator('.editorial-plan-card');
  assert.equal(await banners.count(),3);
  const dims=await banners.evaluateAll(es=>es.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,radius:getComputedStyle(e).borderRadius,background:getComputedStyle(e).backgroundImage,button:getComputedStyle(e.querySelector('.tour-action')).backgroundColor})));
  assert(dims.every(b=>b.w===dims[0].w&&b.radius===dims[0].radius&&b.button===dims[0].button&&b.background!=='none'));assert(dims[0].background.includes('qargha-lake/gallery/gallery-05.webp'));
  if(review)assert.equal(await page.locator('#scheduled-tours .tour-card').count(),0);
  console.log(width,'Tours: three matched photographic pathway banners');
  if(width===1440&&process.env.AT_SCREENSHOTS_DIR){
   if(review){
    await banners.first().scrollIntoViewIfNeeded();
    await page.evaluate(()=>window.scrollTo(0,document.querySelector('.editorial-plan-card').getBoundingClientRect().top+window.scrollY-95));
    const a=await banners.first().boundingBox(),b=await banners.last().boundingBox();
    if(a&&b&&a.y>=0&&b.y+b.height<=1600){await page.screenshot({path:path.join(process.env.AT_SCREENSHOTS_DIR,'Tour-pathway-banners-preview.png'),clip:{x:a.x,y:a.y,width:a.width,height:b.y+b.height-a.y}});}
   }else await banners.first().screenshot({path:path.join(process.env.AT_SCREENSHOTS_DIR,'Scheduled-banner-preview.png')});
  }
 }
 if(review){
  await page.setViewportSize({width:1440,height:1200});
  await page.goto(root+'/tours/bamyan-skiing-tour/',{waitUntil:'domcontentloaded'});
  await page.waitForURL('**/tours/2027-review/bamyan-skiing-tour/');
  const gallery=page.locator('.tour-hero__gallery');
  assert.equal(await gallery.locator('.tour-gallery-tile').count(),5);
  assert.equal(await gallery.locator('img').first().getAttribute('src'),'/assets/images/featured-tours/bamyan-skiing-tour/hero.webp');
  await gallery.locator('img').evaluateAll(es=>es.forEach(e=>e.loading='eager'));
  await page.waitForFunction(()=>[...document.querySelectorAll('.tour-hero__gallery img')].every(e=>e.complete&&e.naturalWidth>0));
  assert((await page.locator('#itinerary h2').textContent()).includes('6-day'));
  if(process.env.AT_SCREENSHOTS_DIR)await gallery.screenshot({path:path.join(process.env.AT_SCREENSHOTS_DIR,'Merged-Bamyan-Ski-Tour-gallery.png')});
  await gallery.locator('.tour-gallery-tile').nth(1).click();
  assert(await page.locator('[data-tour-lightbox]').isVisible());
  await page.locator('.tour-lightbox__close').click();
  assert(!await page.locator('[data-tour-lightbox]').isVisible());
  console.log('Legacy ski URL forwards to the six-day review tour; all five winter photos and lightbox verified.');
 }
 console.log('Safety, visa illustrations and tour pathway checks passed.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
