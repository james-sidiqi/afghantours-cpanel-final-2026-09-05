// Test built static review output using actual rendered cards and itinerary URLs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const dir=path.resolve('dist');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 let file=path.resolve(dir,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!file.startsWith(dir+path.sep)&&file!==dir){res.writeHead(403);return res.end();}
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file)){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 const page=await browser.newPage({viewport:{width:1440,height:920}});
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:920});
  for(const [url,sel,image] of [['/attractions/','.attraction-popup-card','.attraction-card-image'],['/hotels/','.hotel-card','img'],['/regions/central/','.attraction-popup-card','.attraction-card-image'],['/regions/central/','.hotel-card','img']]){
   await page.goto(root+url,{waitUntil:'domcontentloaded'});await page.locator(sel).first().waitFor();
   const cards=await page.locator(sel).evaluateAll((els,image)=>els.map(e=>{
    const box=e.getBoundingClientRect(), im=e.querySelector(image).getBoundingClientRect(),style=getComputedStyle(e);
    return {gap:im.top-box.top,left:im.left-box.left,display:style.display,radius:parseFloat(style.borderRadius),imageHeight:im.height};
   }),image);
   assert(cards.length>1,url+' lacks cards');
   for(const card of cards){assert(card.gap>=0&&card.gap<=2.1,JSON.stringify({url,width,card}));assert(card.radius>=12);assert(card.imageHeight>20);assert.equal(card.display,'flex');}
   console.log(width,url,sel,cards.length,'flush rounded images OK');
  }
 }
 await page.setViewportSize({width:1440,height:920});
 await page.goto(root+'/regions/central/',{waitUntil:'domcontentloaded'});
 const regional=page.locator('.related-tour-card');
 const hrefs=await regional.evaluateAll(es=>es.map(e=>e.getAttribute('href')));
 assert.equal(hrefs.length,8);
 assert(hrefs.every(h=>h.startsWith('/tours/2027-review/')));
 assert.equal(new Set(hrefs).size,8);
 const text=await regional.allTextContents();
 assert(text.some(t=>t.includes('Spring Circuit')&&t.includes('12 Days')));
 assert(text.some(t=>t.includes('Autumn Circuit')&&t.includes('12 Days')));
 assert(text.every(t=>t.includes('Pricing pending')&&!t.includes('$')));
 assert.equal(hrefs.filter(h=>h.endsWith('/weekend-in-kabul/')).length,1);
 for(const [url,ids] of [['/regions/west/',['afghanistan-discovery-tour-spring']],['/regions/north/',['afghanistan-discovery-tour-fall','buzkashi-expedition']],['/regions/south/',['winter-circuit']],['/regions/east/',['winter-circuit']],['/destinations/balkh/',['afghanistan-discovery-tour-fall','buzkashi-expedition']],['/hubs/herat-city/',['afghanistan-discovery-tour-spring']]]){
  await page.goto(root+url,{waitUntil:'domcontentloaded'});
  const links=await page.locator('.related-tour-card').evaluateAll(es=>es.map(e=>e.getAttribute('href')));
  assert.deepEqual(links.map(h=>h.split('/').filter(Boolean).at(-1)).sort(),ids.sort(),url);
  console.log(url,'correct review routes',links.length);
 }
 console.log('All related-tour and layout checks passed.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
