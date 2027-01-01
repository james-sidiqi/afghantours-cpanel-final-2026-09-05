import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from '@playwright/test';

const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:4332';
const path=process.env.CHROMIUM_PATH;
const browser=await chromium.launch({headless:true,...(path?{executablePath:path,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
try {
  for(const width of (process.env.TEST_WIDTHS?process.env.TEST_WIDTHS.split(',').map(Number):[320,375,390,768,1440])){
    const page=await browser.newPage({viewport:{width,height:width<721?812:900},isMobile:width<721,deviceScaleFactor:1,hasTouch:width<721});
    const requests=[];
    page.on('request',r=>requests.push(r.url()));
    await page.goto(base+'/',{waitUntil:'load'});
    await page.locator('.home-hero h1').waitFor();
    assert.equal((await page.locator('.hero-subhead').innerText()).trim(),'American leadership. Afghan hospitality. Memories for a lifetime.');
    assert.equal((await page.locator('.home-hero .lead').innerText()).trim(),'Based in Kabul, AfghanTours is a licensed, American-led tour operator. Together with our experienced local guides, we bring you closer to Afghanistan’s people, history and landscapes through journeys tailored to you.');
    await page.evaluate(()=>document.fonts.ready);
    const words=await page.locator('.home-hero h1').evaluate(h=>{
      const text=h.firstChild, start=text.textContent.indexOf('Afghanistan'), range=document.createRange();
      range.setStart(text,start);range.setEnd(text,start+'Afghanistan'.length);
      return [...range.getClientRects()].map(r=>({x:r.x,width:r.width}));
    });
    assert.equal(words.length,1,'Afghanistan splits at '+width);
    assert.ok(words[0].x+words[0].width<=width+1,'Heading exceeds viewport at '+width);
    assert.equal(await page.locator('body').innerText().then(t=>/PRIVATE 2027 PROGRAM REVIEW|Proposed itineraries for owner review/.test(t)),false);
    assert.ok(await page.locator('.program-card').first().innerText().then(t=>/Day[s]? 1 and 2/.test(t)&&/Day 3 reserved for departure/.test(t)));
    if(width<721){
      // Put the credentials directly beneath the floating control.
      await page.evaluate(()=>{const s=document.querySelector('.trust-line');window.scrollTo(0,s.getBoundingClientRect().top+scrollY-innerHeight+75)});
      await page.waitForFunction(()=>document.documentElement.classList.contains('wa-hidden'));
      assert.equal(await page.locator('.floating-whatsapp').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
      assert.ok(!requests.some(u=>u.includes('/heroes/home/hero.mp4')),'Mobile video downloads');
    }else{
      await page.waitForFunction(()=>document.querySelector('.hero-media source').hasAttribute('src'));
    }
    await page.evaluate(()=>scrollTo(0,0));
    if(process.env.RESULT_DIR)await page.screenshot({path:process.env.RESULT_DIR+'/home-'+width+'.png'});
    const iframe=page.locator('iframe[data-afghantours-map-frame]');
    await iframe.scrollIntoViewIfNeeded();
    const frame=page.frameLocator('iframe[data-afghantours-map-frame]');
    await frame.locator('#map[data-map-renderer]').waitFor({timeout:40000});
    const renderer=await frame.locator('#map').getAttribute('data-map-renderer');
    assert.ok(!requests.some(u=>u.includes('afghanToursRoadNetwork.geojson')),'Road network loads without request');
    assert.ok(!requests.some(u=>u.endsWith('/header-logo.webp')),'Large logo was downloaded');
    const map=await frame.locator('#map').boundingBox();
    assert.ok(map.width>0&&map.height>=245,'Map too small '+width);
    if(width<721){
      const active=frame.locator(".card.active .place-link").last();
      const link=await active.boundingBox();
      const attribution=await frame.locator('.attribution').boundingBox();
      assert.ok(link&&attribution&&link.y+link.height<=attribution.y+1,'Card link clipped at '+width);
    }
    if(process.env.RESULT_DIR)await iframe.screenshot({path:process.env.RESULT_DIR+'/map-'+width+'.png'});
    if(width===390){
      await frame.locator('#toggle-filters').click();
      await frame.locator('.layer-options summary').click();
      await frame.locator('#show-roads').check();
      await page.waitForFunction(()=>true);
      for(let i=0;i<50&&!requests.some(u=>u.includes('afghanToursRoadNetwork.geojson'));i++)await page.waitForTimeout(100);
      assert.ok(requests.some(u=>u.includes('afghanToursRoadNetwork.geojson')),'Road layer not available when enabled');
    }
    console.log(JSON.stringify({width,renderer,mapWidth:map.width,mapHeight:map.height,video:requests.some(u=>u.includes('hero.mp4')),passed:true}));
    await page.close();
  }
}finally{await browser.close();}
