import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:4334';
const path=process.env.CHROMIUM_PATH;
const browser=await chromium.launch({headless:true,...(path?{executablePath:path,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
try{
 for(const width of [390,768,1440]){
  for(const tour of ['weekend-in-kabul','winter-circuit']){
   const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/tours/2027-review/'+tour+'/',{waitUntil:'domcontentloaded'});
   const section=page.locator('#package-options');
   await section.waitFor({state:'visible'});
   await section.scrollIntoViewIfNeeded();
   assert.equal(await section.locator('[data-package-option]').count(),tour==='weekend-in-kabul'?4:3);
   assert.equal(await section.locator('[data-package-option="luxury"]').count(),tour==='weekend-in-kabul'?1:0);
   const expectedColors = {budget:'rgb(49, 92, 69)', standard:'rgb(49, 91, 112)', premium:'rgb(185, 145, 74)', luxury:'rgb(23, 25, 23)'};
   for (const [tier, color] of Object.entries(expectedColors)) {
     const header=section.locator('[data-package-option="'+tier+'"] .package-top');
     if (await header.count()) assert.equal(await header.evaluate(e=>getComputedStyle(e).backgroundColor),color,'Wrong tier color '+tier);
   }

   assert.ok(await section.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Package section overflows at '+width);
   const premium=section.locator('[data-package-option="premium"]');
   await premium.click();
   assert.ok(await premium.locator('input').isChecked());
   assert.equal(await section.locator('[data-package-selection]').innerText(),'Selected package: Premium');
   const budget=section.locator('[data-package-option="budget"]');
   await budget.click();
   assert.equal(await section.locator('[data-package-selection]').innerText(),'Selected package: Budget');
   assert.equal(await premium.locator('input').isChecked(),false);
   assert.equal(await section.locator('input:checked').count(),1);
   assert.match(await section.innerText(),/Selection does not submit an inquiry or reserve a place/);
   assert.ok(!await section.locator('form[action]').count());
   if(tour==='weekend-in-kabul'){
     await section.locator('[data-package-option="luxury"]').click();
     assert.equal(await section.locator('[data-package-selection]').innerText(),'Selected package: Luxury');
   }
   if(process.env.RESULT_DIR)await section.screenshot({path:process.env.RESULT_DIR+'/'+tour+'-'+width+'.png'});
   assert.ok(!errors.some(e=>/package/i.test(e)),errors.join('; '));
   console.log(JSON.stringify({width,tour,tiers:await section.locator('[data-package-option]').count(),passed:true}));
   await page.close();
  }
 }
} finally {await browser.close()}
