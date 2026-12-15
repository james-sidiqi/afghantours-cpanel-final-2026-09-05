import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs';
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const rows=[];
for(const width of [320,375,390,430,768,1024,1440]){
 const p=await b.newPage({viewport:{width,height:900}});await p.goto('http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'});
 const photo=p.locator('.featured-active-image img').first();await photo.scrollIntoViewIfNeeded();const ratio=await photo.evaluate(i=>i.getBoundingClientRect().width/i.getBoundingClientRect().height);assert(ratio>1.65&&ratio<1.9,`landscape feature ratio ${ratio} at ${width}`);
 assert.equal(await p.getByRole('button',{name:'Next featured tour',exact:true}).count(),1);
 assert.equal(await p.locator('.footer-address').getAttribute('title'),'View on AfghanTours Map');
 await p.goto('http://127.0.0.1:3000/maplibre-explorer/index.html?place=TRKB&from=%2Fborder-crossings%2Ftorkham%2F',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('.pin');await p.waitForFunction(()=>typeof map!=='undefined'&&map.getZoom()>=11);
 assert.equal(await p.locator('#hub').inputValue(),'province-NGH');assert.equal(await p.locator('.card.active').getAttribute('data-id'),'TRKB');rows.push({width,featured_ratio:ratio,visible_next_controls:1,deep_link_zoom:await p.evaluate(()=>map.getZoom()),province:'NGH',result:'passed'});await p.close();
}
await b.close();fs.writeFileSync('docs/at-punch-list/final-focus-tests.json',JSON.stringify(rows,null,2)+'\n');console.log('PASS final landscape cards, controls, office label and precise deep links');
