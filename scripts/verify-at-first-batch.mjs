import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const legal=['terms-and-conditions','privacy-policy','cancellation-refund-rescheduling'];
for(const slug of legal){
 const path=`src/content/legal/${slug}.md`,before=execFileSync('git',['show',`de515822:${path}`],{encoding:'utf8'});
 assert.equal(fs.readFileSync(path,'utf8'),before.replaceAll('/policies/#cancellation-refund-rescheduling','/cancellation-refund-rescheduling/').replaceAll('/policies/#privacy','/privacy/'));
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const results=[];
for(const width of [320,375,390,430,768,1024,1440]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const [name,path] of [['policies','/policies/'],['terms','/terms/'],['privacy','/privacy/'],['cancellation','/cancellation-refund-rescheduling/']]){
  assert.equal((await page.goto('http://127.0.0.1:3000'+path)).status(),200);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} overflow ${width}`);
  if(name==='policies'){
   for(const id of ['privacy','terms','cancellation-refund-rescheduling']){assert.equal(await page.locator('#'+id).count(),1);await page.goto('http://127.0.0.1:3000/policies/#'+id);assert(await page.locator('#'+id+' a').first().getAttribute('href'));}
  }else{
   const links=await page.locator('.policy-body nav a').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
   assert(links.length>5);
   for(const href of links)assert.equal(await page.locator(href).count(),1,href);
   if(width<800){await page.locator('.policy-mobile-contents summary').click();await page.locator('.policy-mobile-contents nav a').first().click();assert(new URL(page.url()).hash);}
  }
  if([390,768,1440].includes(width)){await page.goto('http://127.0.0.1:3000'+path,{waitUntil:'domcontentloaded'});await page.evaluate(()=>scrollTo(0,0));}if([390,768,1440].includes(width))await page.screenshot({path:`docs/at-punch-list/screenshots/after-${name}-${width}.png`,fullPage:name==='policies'});
 }
 await page.goto('http://127.0.0.1:3000/maplibre-explorer/index.html?mode=experiences');
 await page.waitForSelector('.card');
 assert.equal(await page.locator('.card').count(),4);
 assert.equal(await page.locator('#activity-select option').count(),32);
 await page.selectOption('#activity-select','hiking');assert.equal(await page.locator('.card').count(),0);assert.match(await page.locator('#activity-note').textContent(),/No reviewed/);
 await page.selectOption('#activity-select','skiing');assert.equal(await page.locator('.card').count(),1);
 await page.selectOption('#activity-select','');if(await page.locator('#toggle-filters').isVisible())await page.locator('#toggle-filters').click();await page.selectOption('#category','Culinary Experiences');assert.equal(await page.locator('.card').count(),0);
 await page.selectOption('#category','Cultural Experiences');assert.equal(await page.locator('.card').count(),3);
 await page.fill('#query','Faizabad');assert.equal(await page.locator('.card').count(),1);
 await page.locator('#reset').click();assert.equal(await page.locator('.card').count(),4);
 if([390,768,1440].includes(width))await page.screenshot({path:`docs/at-punch-list/screenshots/after-experiences-map-${width}.png`});
 assert.deepEqual(errors,[]);results.push({width,policies:'passed',mapCardsFilters:'passed'});await page.close();
}
await browser.close();fs.writeFileSync('docs/at-punch-list/first-batch-tests.json',JSON.stringify({browser:'System Chromium, headless emulation; no real Safari/iOS device',results},null,2)+'\n');console.log('PASS: seven viewport policy/navigation/map-data checks; legal text unchanged except five link targets.');
