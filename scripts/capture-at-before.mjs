import {chromium} from 'playwright';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const routes=[['home','/'],['destinations','/destinations/'],['activities','/activities/'],['cultural','/cultural-experiences/'],['culinary','/cultural-experiences/culinary/'],['transport','/transportation/'],['border','/border-crossings/torkham/'],['diaspora','/return-journeys/diaspora/'],['tour','/tours/weekend-in-kabul/']];
for(const width of [390,768,1440]){
 const page=await browser.newPage({viewport:{width,height:900}});
 for(const [name,path] of routes){await page.goto('http://127.0.0.1:4174'+path,{waitUntil:'domcontentloaded'});await page.waitForTimeout(250);await page.screenshot({path:`docs/at-punch-list/screenshots/before-${name}-${width}.png`,fullPage:['activities','transport','border'].includes(name)});}
 await page.close();
}
await browser.close();
