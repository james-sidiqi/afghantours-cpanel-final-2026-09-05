import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const routes=[['home','/'],['destinations','/destinations/'],['activities','/activities/'],['cultural','/cultural-experiences/'],['culinary','/cultural-experiences/culinary/'],['transport','/transportation/'],['border','/border-crossings/torkham/'],['diaspora','/return-journeys/diaspora/'],['tour','/tours/weekend-in-kabul/']];
const report=[];
for(const width of [320,375,390,430,768,1024,1440]){
 const page=await browser.newPage({viewport:{width,height:900}});let errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [name,path] of routes){
  errors=[];assert.equal((await page.goto('http://127.0.0.1:3000'+path,{waitUntil:'domcontentloaded'})).status(),200);
  await page.waitForTimeout(150);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`overflow ${name} ${width}`);
  if(name==='home'){
   assert.equal(await page.locator('a[href="/return-journeys/"] img').last().getAttribute('src'),'/assets/images/return-journeys/diaspora/afghan-diaspora-heritage.webp');
   const preview=page.locator('[data-featured-open]').first();await preview.click();assert(await page.locator('[data-featured-modal]').isVisible());await page.locator('[data-featured-modal] button[data-featured-close]').first().click();
  }
  if(name==='activities'){
   const bird=page.locator('a[href="/activities/birding/"] .discovery-card__photo');assert.match(await bird.getAttribute('src'),/peacock-kabul/);
   if(width<=640){const dims=await bird.evaluate(i=>({w:i.clientWidth,h:i.clientHeight}));assert(dims.w>dims.h);}
  }
  if(name==='transport'){
   assert.equal(await page.locator('.fleet-card a').count(),0);
   for(const title of ['Budget Taxi','Budget Sedan','Budget SUV'])assert.match(await page.locator('.fleet-card').filter({has:page.getByRole('heading',{name:title,exact:true})}).textContent(),/Up to 2 guests \+ 1 guide/);
   await page.locator('[name="size"]').fill('3');await page.locator('[data-vehicle-filter] button[type="submit"]').click();
   assert.equal(await page.locator('.fleet-card:not([hidden])').filter({hasText:'Budget SUV'}).count(),0);
   await page.locator('[data-vehicle-filter] button[type="reset"]').click();
   const rail=page.locator('.storytelling .horizontal-rail');await rail.scrollIntoViewIfNeeded();await page.locator('.storytelling [data-rail-step="1"]').click();await page.waitForTimeout(500);assert(await rail.evaluate(e=>e.scrollLeft)>0);
  }
  if(name==='border')assert(await page.getByRole('heading',{name:'Planning Your Arrival in Afghanistan'}).isVisible());
  if(name==='diaspora')assert.equal(await page.locator('.rj-hero-photo').getAttribute('fetchpriority'),'high');
  assert.deepEqual(errors,[],`${name} ${width} JS errors`);
  if([390,768,1440].includes(width)){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:`docs/at-punch-list/screenshots/after-${name}-${width}.png`,fullPage:['activities','transport','border'].includes(name)});}
  report.push({width,page:name,result:'passed'});console.log('PASS',width,name);
 }
 await page.goto('http://127.0.0.1:3000/maplibre-explorer/index.html?place=TRKB&from=%2Fborder-crossings%2Ftorkham%2F',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('.pin');await page.waitForTimeout(1000);assert.equal(await page.locator('.card.active').getAttribute('data-id'),'TRKB');assert.equal(await page.locator('.map-return').getAttribute('href'),'/border-crossings/torkham/');assert(await page.evaluate(()=>map.getZoom())>=11);
 await page.goto('http://127.0.0.1:3000/maplibre-explorer/index.html?mode=experiences',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelectorAll('.pin').length===4);
 await page.locator('.pin[aria-label="Buzkashi Grounds — Kabul"]').click();assert.equal(await page.locator('.card.active').getAttribute('data-id'),'CUL-BUZ-KBL');
 assert.equal(await page.locator('.pin[aria-pressed="true"] img').evaluate(i=>Math.round(i.getBoundingClientRect().width)),42);
 await page.locator('.card[data-id="ACT-SKI-KOH"] button').first().click();assert.equal(await page.locator('.pin[aria-pressed="true"]').getAttribute('aria-label'),'Skiing — Koh-e-Baba area');
 await page.close();
}
fs.writeFileSync('docs/at-punch-list/release-browser-tests.json',JSON.stringify({method:'System Chromium headless emulation, seven viewports; not real device or Safari',checks:report},null,2));
const iconPage=await browser.newPage({viewport:{width:1100,height:1200}});await iconPage.goto('http://127.0.0.1:4175/icon-preview/');await iconPage.screenshot({path:'docs/at-punch-list/icon-preview/three-pin-preview.png',fullPage:true});
await browser.close();fs.writeFileSync('docs/at-punch-list/release-browser-tests.json',JSON.stringify({method:'System Chromium headless emulation, seven viewports; not real device or Safari',checks:report},null,2));console.log('PASS release browser checks',report.length);
