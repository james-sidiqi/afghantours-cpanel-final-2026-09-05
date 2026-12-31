// Validate the same reusable price panel across every tour-card placement.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';
import {chromium} from 'playwright';
const review=process.argv.includes('--review');
const directory=path.resolve('dist');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 let f=path.resolve(directory,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!f.startsWith(directory+path.sep)&&f!==directory){res.writeHead(403);return res.end();}
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 if(!fs.existsSync(f)){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1030}});
 const variants=review?[
 ['/tours/2027-review/','.program-card',8],['/tours/all/','.program-card',8],['/','.program-card',3],['/regions/central/','.related-tour-card',8]
 ]:[
 ['/','.journey:not([hidden])',3],['/tours/all/','.tour-card',1],['/tours/','.featured-active-card',1],['/regions/central/','.related-tour-card',1]
 ];
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:1030});
  for(const [url,sel,count] of variants){
   await page.goto(root+url,{waitUntil:'domcontentloaded'});
   const cards=page.locator(sel);
   assert(review?await cards.count()===count:await cards.count()>=count, url+' card count');
   const data=await cards.evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().width>0).map(el=>{
    const panel=el.querySelector('[data-tour-price]'),number=panel?.querySelector('.price-number'),box=el.getBoundingClientRect(),pb=panel?.getBoundingClientRect(),style=number&&getComputedStyle(number);
    return {status:panel?.dataset.priceStatus,label:panel?.textContent,number:number?.textContent,font:parseFloat(style?.fontSize||'0'),weight:parseFloat(style?.fontWeight||'0'),inside:pb&&pb.left>=box.left-1&&pb.right<=box.right+1};
   }));
   assert(data.length>0);
   for(const x of data){assert(x.inside,JSON.stringify({url,width,x}));assert(x.font>=18&&x.weight>=800,JSON.stringify(x));if(review){assert.equal(x.status,'pending');assert(x.label.includes('Pricing pending'));assert(!/\$\d/.test(x.label));}else if(x.status==='numeric'){assert(x.label.includes('From:'));assert(/^\$[\d,]+/.test(x.number));}else assert.equal(x.status,'proposal');}
   if(review&&url==='/tours/all/') {
    assert.equal(await page.locator('.tour-card').count(),0,'legacy catalog cards remain in review');
    assert.equal(await page.locator('section#scheduled-private-tours').count(),0,'duplicate band remains');
   }
   console.log(width,url,data.length,'price panels verified');
   if(process.env.AT_SCREENSHOTS_DIR&&((review&&url==='/tours/2027-review/')||(!review&&url==='/'))){
    await cards.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    const target=process.env.AT_SCREENSHOTS_DIR;
    if(width===1440){
     const first=cards.first(),third=cards.nth(2);
     const a=await first.boundingBox(),b=await third.boundingBox();
     if(a&&b&&a.y>=0&&b.y>=0&&a.x>=0){await page.screenshot({path:path.join(target,review?'2027-tour-cards-preview.png':'Existing-price-format-example.png'),clip:{x:a.x,y:a.y,width:b.x+b.width-a.x,height:Math.min(Math.max(a.height,b.height),1030-a.y)}});}
    }else if(review){await cards.first().screenshot({path:path.join(target,'2027-tour-card-mobile-preview.png')});}
   }
  }
 }
 console.log('Tour card presentation tests passed.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
