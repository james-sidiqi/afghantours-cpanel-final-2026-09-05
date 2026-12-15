import { chromium } from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
fs.mkdirSync('docs/at-punch-list/screenshots',{recursive:true});
for(const width of [390,820,1440]){
 const page=await browser.newPage({viewport:{width,height:900}});
 for(const [name,path] of [['policies','/policies/'],['terms','/terms/'],['experiences-map','/maplibre-explorer/index.html?mode=experiences']]){
  await page.goto('http://127.0.0.1:4174'+path,{waitUntil:'networkidle'});
  await page.screenshot({path:`docs/at-punch-list/screenshots/before-${name}-${width}.png`,fullPage:name!=='terms'});
 }
 await page.close();
}
await browser.close();
