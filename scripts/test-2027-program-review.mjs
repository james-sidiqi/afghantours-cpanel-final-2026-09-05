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
assert.match(winterWeekend.days_detail[1].client_plan,/December 1 and the last day of February/);
const winterPhoto='/assets/images/featured-tours/weekend-in-kabul/winter-buzkashi-kabul.webp';
const buzkashiHero='/assets/images/featured-tours/buzkashi-expedition/owner-tour-hero.webp';
assert.deepEqual(data.products.filter(p=>p.gallery.includes(winterPhoto)).map(p=>p.review_id),['weekend-in-kabul-winter']);
assert.deepEqual(data.products.filter(p=>p.gallery.includes(buzkashiHero)).map(p=>p.review_id),['buzkashi-expedition']);
assert.equal(data.products.find(p=>p.review_id==='buzkashi-expedition').hero,buzkashiHero);
const ski=data.products.find(p=>p.code==='BSKI');
const skiHero='/assets/images/featured-tours/bamyan-skiing-tour/hero.webp';
assert.equal(ski.days,6);
assert.equal(ski.nights,5);
assert.equal(ski.hero,skiHero);
assert.equal(ski.gallery.length,5);
assert.equal(new Set(ski.gallery).size,5);
assert.ok(ski.gallery.every(path=>data.canonical_review_photo_hashes[path]));
assert.ok(!ski.gallery.some(path=>path.includes('baburs-gardens')));
const policy=JSON.parse(fs.readFileSync('data/tour-planning-policy.json','utf8'));
for(const p of policy.request_only){assert.equal(p.auto_include,false); assert.equal(p.auto_group,false); assert.equal(p.auto_fallback,false)}
assert.equal(policy.kabul_buzkashi.start_mmdd,'12-01');
assert.equal(policy.kabul_buzkashi.end_month,2);
assert.equal(policy.kabul_buzkashi.end_day,'last_day');
assert.equal(policy.kabul_buzkashi.requires_confirmed_match,true);
const kabulClusters=policy.kabul_attraction_clusters.clusters;
assert.equal(kabulClusters.length,7);
const requestIds=new Set(policy.request_only.map(x=>x.id));
for(const group of kabulClusters) for(const item of group.members) assert.equal(item.request_only,requestIds.has(item.attraction_code));
assert.ok(requestIds.has('KBL-023'));
assert.ok(kabulClusters.some(g=>g.members.some(m=>m.attraction_code==='KBL-019')));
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
  const attractions=JSON.parse(fs.readFileSync('dist/data/maps/afghanToursAttractions.json','utf8'));
  const options=JSON.parse(fs.readFileSync('dist/data/byot-options.json','utf8'));
  for(const [code,slug] of [['KBL-019','tomb-of-nader-khan'],['KBL-023','british-cemetery']]){
    assert.ok(attractions.some(a=>a.code===code&&a.slug===slug));
    assert.ok(options.attractions[code]);
    const html=fs.readFileSync('dist/attractions/'+slug+'/index.html','utf8');
    assert.ok(!html.includes('http-equiv="refresh"'));
    assert.ok(fs.readFileSync('dist/sitemap.xml','utf8').includes('/attractions/'+slug+'/'));
  }
  assert.ok(fs.readFileSync('dist/attractions/british-cemetery/index.html','utf8').includes('Access to the British Cemetery is not always guaranteed'));
  assert.ok(!fs.existsSync('dist/tours/2027-review/index.html'));
  assert.ok(!fs.existsSync('dist/assets/images/2027-review'));
  for(const f of ['dist/index.html','dist/tours/index.html','dist/tours/all/index.html']) {
    const html=fs.readFileSync(f,'utf8');
    assert.ok(!html.includes('/tours/2027-review/'));
    assert.doesNotMatch(html,/PRIVATE 2027 PROGRAM REVIEW|Proposed itineraries for owner review/);
  }
}
if(process.argv.includes('--built-review')){
  const previewHome=fs.readFileSync('dist/index.html','utf8');
  assert.doesNotMatch(previewHome,/PRIVATE 2027 PROGRAM REVIEW|Proposed itineraries for owner review/);
  assert.match(previewHome,/Days 1 and 2, with Day 3 reserved for departure/);
  const oldSki=fs.readFileSync('dist/tours/bamyan-skiing-tour/index.html','utf8');
  assert.match(oldSki,/http-equiv=["']?refresh/i);
  assert.ok(oldSki.includes('content="0;url=/tours/2027-review/bamyan-skiing-tour/"'));
  assert.ok(!oldSki.includes('https://afghantours.com/tours/2027-review/'));
  const mergedSki=fs.readFileSync('dist/tours/2027-review/bamyan-skiing-tour/index.html','utf8');
  assert.ok(ski.gallery.every(photo=>mergedSki.includes(photo)));
  assert.equal((mergedSki.match(/<button class="tour-gallery-tile[^"]*"[^>]*data-tour-gallery-index=/g)||[]).length,5);
  assert.match(mergedSki,/6-day journey/);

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
  assert.ok(winterWeekendHTML.includes(winterPhoto));
  const buzkashiHTML=fs.readFileSync('dist/tours/2027-review/buzkashi-expedition/index.html','utf8');
  assert.ok(buzkashiHTML.includes(buzkashiHero)&&!buzkashiHTML.includes(winterPhoto));
  assert.ok(!winterWeekendHTML.includes(buzkashiHero));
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
