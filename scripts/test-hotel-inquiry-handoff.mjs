// Run against an authorised local/static review build, never deliver an inquiry.
// TEST_BASE_URL=http://127.0.0.1:4332 node scripts/test-hotel-inquiry-handoff.mjs
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:4332';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
try {
  const page=await browser.newPage();
  let payload;
  // Block *every* non-GET/HEAD request. Only the mocked inquiry endpoint gets a success response.
  await page.route('**/*',async route=>{
    const req=route.request();
    if(new URL(req.url()).origin!==new URL(base).origin) return route.abort();
    if(['GET','HEAD'].includes(req.method())) return route.continue();
    if(req.method()==='POST' && new URL(req.url()).pathname==='/tour-inquiry.php'){
      payload=req.postData();
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,message:'Synthetic non-delivering test'})});
    }
    return route.abort();
  });
  const cases=[
    ['/hotels/', 'Khyber Hotel', 'Kabul', 'khyber_kabul'],
    ['/hotels/', 'Arg Hotel', 'Herat', 'arg_herat'],
    ['/hotels/', 'Gholghola Hotel', 'Bamyan', 'gholghola'],
    ['/hotels/', 'Royal Hotel', 'Kandahar', 'royal_kandahar'],
    ['/hotels/', 'Royal Hotel', 'Bamyan', 'royal_bamyan'],
    ['/hubs/herat-city/', 'Arg Hotel', 'Herat', 'arg_herat'],
  ];
  for(const [route,hotel,city,slug] of cases){
    await page.goto(new URL(route,base).href);
    const buttons=page.locator('[data-hotel-index]');
    let found=false;
    for(let i=0;i<await buttons.count();i++){
      await buttons.nth(i).click();
      const title=await page.locator('#hotel-modal-title').innerText();
      const hub=await page.locator('#hotel-modal-hub').innerText();
      if(title===hotel&&hub===city){found=true;break;}
      await page.locator('button[data-close-hotel]').first().click();
    }
    assert.ok(found,hotel+' '+city);
    const description=await page.locator('#hotel-modal-description').innerText();
    assert.ok(description.includes(hotel)&&description.includes(city),description);
    const a=page.locator('#hotel-modal-contact');
    const href=new URL(await a.getAttribute('href'),base);
    const label=hotel+' — '+city;
    assert.equal(href.pathname,'/contact/');
    assert.equal(href.searchParams.get('entity_name'),label);
    assert.equal(href.searchParams.get('entity_slug'),slug);
    await Promise.all([page.waitForURL(u=>u.pathname==='/contact/'),a.click()]);
    await page.waitForFunction(()=>!!document.getElementById('entityNameInput')?.value);
    assert.equal(await page.locator('#entityNameInput').inputValue(),label);
    assert.equal(await page.locator('#entitySlugInput').inputValue(),slug);
    const interest=await page.locator('#interestInput').inputValue();
    assert.ok(interest.includes(hotel),interest);
    await page.locator('[name=name]').fill('Synthetic test');
    await page.locator('#emailInput').fill('synthetic@example.invalid');
    payload=null;
    await page.locator('#contactSubmitBtn').click();
    await page.waitForFunction(()=>document.getElementById('contactFormStatus')?.textContent.includes('Synthetic non-delivering test'));
    assert.ok(payload?.includes(label)&&payload.includes(slug), 'Property context was lost from mocked form POST');
    console.log('Passed:',hotel,city,route);
  }
}finally{await browser.close();}
