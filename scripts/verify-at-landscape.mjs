import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs';
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const results=[];
for(const viewport of [{width:844,height:390},{width:1180,height:820}]){
 const p=await b.newPage({viewport});for(const path of ['/activities/','/transportation/','/policies/','/terms/']){
  assert.equal((await p.goto('http://127.0.0.1:3000'+path,{waitUntil:'domcontentloaded'})).status(),200);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));results.push({viewport,path,result:'passed'});
 }
 const bird=p.locator('a[href="/activities/birding/"] .discovery-card__photo');await p.goto('http://127.0.0.1:3000/activities/',{waitUntil:'domcontentloaded'});await bird.scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('a[href="/activities/birding/"] .discovery-card__photo')?.naturalWidth>0);await p.close();
}
await b.close();fs.writeFileSync('docs/at-punch-list/landscape-tests.json',JSON.stringify({method:'Headless Chromium emulation; no real device',results},null,2)+'\n');console.log('PASS landscape and visible Birding image');
