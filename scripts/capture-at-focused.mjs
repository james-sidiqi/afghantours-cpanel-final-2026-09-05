import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const sections=[['culinary-background','/destinations/','.food-culture-band'],['return-card','/','.custom-card[href="/return-journeys/"]'],['featured-tours','/','#featured-section'],['story','/transportation/','.transport-intro'],['standards','/transportation/','.planning-section'],['vehicles','/transportation/','.fleet'],['tour-related','/tours/weekend-in-kabul/','.tour-related'],['eid-gah-existing-pending-original','/attractions/eid-gah-mosque/','main']];
for(const phase of ['before','after'])for(const width of [390,768,1440]){
 const page=await browser.newPage({viewport:{width,height:900}});
 for(const [name,path,selector]of sections){
  await page.goto(`http://127.0.0.1:${phase==='before'?4174:3000}${path}`,{waitUntil:'domcontentloaded'});
  const section=page.locator(selector).first();if(!await section.count())continue;
  await section.scrollIntoViewIfNeeded();await page.locator('img').evaluateAll(imgs=>imgs.forEach(i=>i.loading='eager'));await page.waitForTimeout(400);
  await section.screenshot({style:'[data-site-header]{visibility:hidden!important}',path:`docs/at-punch-list/screenshots/${phase}-${name}-${width}.png`});
 }
 await page.close();
}
await browser.close();
