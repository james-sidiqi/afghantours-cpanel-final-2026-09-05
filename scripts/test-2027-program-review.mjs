import assert from 'node:assert/strict';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync('data/2027-tour-review.json','utf8'));
assert.equal(data.products.length,11);
assert.equal(data.products.reduce((n,p)=>n+p.days_detail.length,0),83);
assert.equal(new Set(data.products.map(p=>p.review_id)).size,11);
for(const p of data.products){
  assert.equal(p.days_detail.length,p.days);
  assert.equal(p.days-1,p.nights);
  assert.equal(p.days_detail[0].overnight_hub,'Kabul');
  assert.equal(p.days_detail.at(-2).overnight_hub,'Kabul');
  assert.equal(p.days_detail.at(-1).overnight_hub,null);
  assert.equal(p.days_detail[0].day,1);
  assert.ok(p.days_detail[0].client_plan.toLowerCase().includes('measure'));
  for(const key of ['price_from','departure_dates','price','supplier_costs','departure_candidates']) assert.ok(!(key in p));
}
const weekends=data.products.filter(p=>p.code==='WKND');
assert.equal(weekends.length,4);
for(const p of weekends){
  assert.match(p.days_detail[0].client_plan,/Kabul International Airport/);
  assert.match(p.days_detail[0].client_plan,/visit|explore|browse/);
  assert.match(p.days_detail[1].client_plan,/fitting and collection/);
  assert.equal(p.days_detail[2].client_plan,'Breakfast when flight timing allows, airport transfer and departure.');
}
assert.match(weekends.find(p=>p.variant==='Winter').days_detail[1].client_plan,/closed on Fridays/);
for(const v of ['Spring','Autumn']) assert.match(weekends.find(p=>p.variant===v).days_detail[1].client_plan,/kite flying/i);
const winterWeekend=weekends.find(p=>p.variant==='Winter');
assert.match(winterWeekend.days_detail[1].client_plan,/Chainaki/);
assert.match(winterWeekend.days_detail[1].client_plan,/If a Buzkashi match is confirmed/);
const policy=JSON.parse(fs.readFileSync('data/tour-planning-policy.json','utf8'));
for(const p of policy.request_only){assert.equal(p.auto_include,false); assert.equal(p.auto_group,false); assert.equal(p.auto_fallback,false)}
assert.deepEqual([policy.noshaq_climbing.start_mmdd,policy.noshaq_climbing.end_mmdd],['06-15','08-31']);
assert.deepEqual([policy.wakhan.start_mmdd,policy.wakhan.end_mmdd],['06-01','09-15']);
if(process.argv.includes('--built-normal') || process.argv.includes('--built-review')){
  const media = '/assets/images/custom-tours/media-support/media-journalist-support.webp';
  assert.ok(fs.existsSync('dist'+media));
  for(const f of ['dist/tours/index.html','dist/tours/all/index.html','dist/specialist-services/index.html','dist/specialist-services/media-journalist/index.html']){
    const html = fs.readFileSync(f,'utf8');
    assert.ok(html.includes(media), 'Missing approved media photograph in '+f);
    assert.ok(!html.includes('/assets/images/2027-review/media-journalist-support.webp'));
  }
  const detail = fs.readFileSync('dist/specialist-services/media-journalist/index.html','utf8');
  assert.match(detail, /property="og:image" content="[^"]*media-journalist-support\.webp"/);
}
if(process.argv.includes('--built-normal')){
  assert.ok(!fs.existsSync('dist/tours/2027-review/index.html'));
  assert.ok(!fs.existsSync('dist/assets/images/2027-review'));
  for(const f of ['dist/index.html','dist/tours/index.html','dist/tours/all/index.html']) assert.ok(!fs.readFileSync(f,'utf8').includes('/tours/2027-review/'));
}
if(process.argv.includes('--built-review')){
  const home=fs.readFileSync('dist/tours/2027-review/index.html','utf8');
  assert.equal((home.match(/data-2027-variant=/g)||[]).length,8);
  assert.equal((home.match(/data-2027-variant="weekend-in-kabul"/g)||[]).length,1);
  const weekend=fs.readFileSync('dist/tours/2027-review/weekend-in-kabul/index.html','utf8');
  for(const p of data.products.filter(p=>p.code==='WKND')) assert.ok(weekend.includes('href="/tours/2027-review/'+p.review_id+'/"'));
  for(const id of ['weekend-in-kabul', ...weekends.map(p=>p.review_id)]){
    const html=fs.readFileSync('dist/tours/2027-review/'+id+'/index.html','utf8');
    assert.ok(html.includes('No two weekends are exactly alike.'));
    assert.ok(html.includes('Day 3 is reserved for your departure.'));
    assert.ok(html.includes('data-explore-map-day="1"')&&html.includes('data-explore-map-day="2"'));
  }
  const spring=data.products.find(p=>p.review_id==='weekend-in-kabul-spring');
  const springHTML=fs.readFileSync('dist/tours/2027-review/weekend-in-kabul-spring/index.html','utf8');
  assert.ok(springHTML.includes('Paghman Hill Castle')&&springHTML.includes('Spoghmai Restaurant'));
  assert.ok(springHTML.includes('data-explore-map-day="2"'));
  assert.ok(springHTML.includes('/cultural-experiences/gudiparan-bazi/'));
  const fallWeekend=fs.readFileSync('dist/tours/2027-review/weekend-in-kabul-autumn/index.html','utf8');
  const winterWeekendHTML=fs.readFileSync('dist/tours/2027-review/weekend-in-kabul-winter/index.html','utf8');
  assert.ok(fallWeekend.includes('/cultural-experiences/gudiparan-bazi/'));
  assert.ok(winterWeekendHTML.includes('/cultural-experiences/culinary/kabul-chainaki/')&&winterWeekendHTML.includes('/cultural-experiences/buzkashi/'));
  assert.ok(spring.days_detail[1].client_plan.includes('custom Afghan outfit'));
  const sitemap=fs.readFileSync('dist/sitemap.xml','utf8');
  assert.ok(!sitemap.includes('/2027-review/'));
  for(const p of data.products){
    const html=fs.readFileSync('dist/tours/2027-review/'+p.review_id+'/index.html','utf8');
    assert.equal((html.match(/data-2027-day=/g)||[]).length,p.days);
    assert.ok(html.includes('noindex,nofollow,noarchive'));
    assert.ok(!html.includes('data-booking-departures'));
    assert.ok(!html.includes('data-departure-id='));
  }
}
console.log('2027 program: 11 variants, 83 days, policies and review separation checked');
