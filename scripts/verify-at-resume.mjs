import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const results=[];
for(const width of [390,768,1440]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 assert.equal((await page.goto('http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'})).status(),200);
 const logo=page.locator('[data-site-header] .site-brand img');await logo.waitFor();await page.waitForFunction(()=>document.querySelector('[data-site-header] .site-brand img').naturalWidth>0);
 const logoSrc=await logo.evaluate(i=>i.currentSrc);assert.match(logoSrc,/header-logo-(120|240)\.webp/);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const photo=page.locator('.featured-active-image img').first();await photo.scrollIntoViewIfNeeded();const ratio=await photo.evaluate(i=>i.clientWidth/i.clientHeight);assert(ratio>1.65&&ratio<1.9);
 await page.locator('#featured-section').screenshot({path:`docs/at-punch-list/screenshots/resume-featured-${width}.png`,style:'[data-site-header]{visibility:hidden!important}'});
 const why=page.locator('.why-background');assert.equal(await why.getAttribute('loading'),'lazy');await why.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.why-background').naturalWidth>0);
 if(width===768)await page.locator('.why-section').screenshot({path:'docs/at-punch-list/screenshots/resume-why-768.png',style:'[data-site-header]{visibility:hidden!important}'});
 assert.deepEqual(errors,[]);results.push({width,logoSrc:new URL(logoSrc).pathname,featuredRatio:ratio,lazyBackgroundLoaded:true,overflow:false,jsErrors:errors});await page.close();
}
await browser.close();fs.writeFileSync('docs/at-punch-list/resume-targeted-tests.json',JSON.stringify({scope:'Only latest header/logo/background edits and near-complete tablet layout; reused prior evidence for other changes',browser:'System Chromium, headless viewport emulation',results},null,2)+'\n');console.log('PASS targeted resume checks: 390, 768, 1440');
