import {chromium} from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const report={conditions:{browser:'System Chromium, headless, emulated viewport 390x844 DPR1; not real phone',cache:'disabled',download_bytes_sec:200000,upload_bytes_sec:75000,latency_ms:150,cpu_throttle:4,sample_seconds:8,samples_per_case:1,server:'Local Python static HTTP, no production CDN/server latency; measurements are illustrative single runs, not a field-performance guarantee'},results:[]};
for(const phase of ['before','after'])for(const path of ['/return-journeys/diaspora/','/activities/','/']){
 const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();
 const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:75000});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await page.addInitScript(()=>{window.atMetrics={lcp:0,cls:0,lcpElement:''};new PerformanceObserver(list=>{const e=list.getEntries().at(-1);window.atMetrics.lcp=e.startTime;window.atMetrics.lcpElement=e.element?.tagName||''}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.atMetrics.cls+=e.value}).observe({type:'layout-shift',buffered:true})});
 await page.goto(`http://127.0.0.1:${phase==='before'?4174:3000}${path}`,{waitUntil:'domcontentloaded'});await page.waitForTimeout(8000);
 const data=await page.evaluate(()=>({metrics:window.atMetrics,images:performance.getEntriesByType('resource').filter(e=>/\.(webp|png|jpg|avif)(?:\?|$)/i.test(e.name)).map(e=>({path:new URL(e.name).pathname,start_ms:e.startTime,duration_ms:e.duration,encoded_bytes:e.encodedBodySize,transferred_bytes:e.transferSize})),selectedHero:document.querySelector('.rj-hero-photo')?.currentSrc||null}));
 report.results.push({phase,path,...data,total_image_transfer_bytes:data.images.reduce((n,e)=>n+e.transferred_bytes,0)});console.log('MEASURED',phase,path,data.metrics);await context.close();
}
await browser.close();fs.writeFileSync('docs/at-punch-list/performance.json',JSON.stringify(report,null,2)+'\n');
