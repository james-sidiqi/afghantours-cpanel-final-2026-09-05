import assert from 'node:assert/strict';
import fs from 'node:fs';
import {packageTiersForTour,packageOptions,lowestApprovedPackagePrice,packageStartingLabel,validateReviewPreview,reviewPackageOptionsWithPreview,previewStartingLabel} from '../src/lib/tourPackages.mjs';
const products=JSON.parse(fs.readFileSync('data/2027-tour-review.json','utf8')).products;
const retail=JSON.parse(fs.readFileSync('data/2027-package-prices.json','utf8')).offers;
const weekend=products.filter(p=>p.code==='WKND'), others=products.filter(p=>p.code!=='WKND');
assert.equal(weekend.length,4);
for(const p of products){
 assert.deepEqual(packageTiersForTour(p).map(x=>x.id),p.code==='WKND'?['budget','standard','premium','luxury']:['budget','standard','premium']);
 assert.equal(lowestApprovedPackagePrice([p],[]),null,'No price without an approved record');
}
for (const record of retail) {
 const product=products.find(p=>p.review_id===record.review_id);
 assert.ok(product && packageTiersForTour(product).some(t=>t.id===record.tier),'Unrecognized or ineligible package tier');
 assert.equal(record.retail_status,'approved','Draft rates are not publishable records');
 assert.ok(record.availability==='available' || record.availability==='unavailable');
}
const row=(product,tier,price,retail_status='approved',availability='available')=>({review_id:product.review_id,tier,price_usd:price,retail_status,availability});
const fixture=[row(weekend[0],'budget',749),row(weekend[0],'standard',899),row(weekend[0],'luxury',1499),row(weekend[1],'budget',649),row(weekend[2],'budget',499,'draft'),row(weekend[3],'budget',529,'approved','unavailable'),row(others[0],'luxury',99),row(others[0],'premium',1299)];
assert.equal(lowestApprovedPackagePrice([weekend[0]],fixture),749);
assert.equal(packageStartingLabel(weekend,fixture),'From: $649 per person, twin sharing');
assert.equal(lowestApprovedPackagePrice([others[0]],fixture),1299);
assert.equal(lowestApprovedPackagePrice([weekend[2]],fixture),null);
assert.equal(packageOptions(weekend[3],fixture)[0].status,'unavailable');
assert.equal(lowestApprovedPackagePrice([weekend[0]],[row(weekend[0],'budget',100),row(weekend[0],'budget',200)]),null);
assert.equal(lowestApprovedPackagePrice([weekend[0]],[row(weekend[0],'budget',0)]),null);
assert.equal(lowestApprovedPackagePrice([weekend[0]],[row(weekend[0],'budget','749')]),null);
const privateRows=validateReviewPreview({status:'PROPOSED_OWNER_REVIEW_ONLY',currency:'USD',offers:[{review_id:weekend[0].review_id,tier:'budget',price_usd:649},{review_id:weekend[1].review_id,tier:'budget',price_usd:599}]},products);
assert.equal(previewStartingLabel(weekend,[],privateRows),'From: $599 per person, twin sharing · Proposed rate');
assert.equal(reviewPackageOptionsWithPreview(weekend[0],[],privateRows)[0].status,'proposed');
assert.equal(reviewPackageOptionsWithPreview(weekend[0],[row(weekend[0],'budget',749)],privateRows)[0].price,749);
assert.throws(()=>validateReviewPreview({status:'PROPOSED_OWNER_REVIEW_ONLY',currency:'USD',offers:[{review_id:others[0].review_id,tier:'luxury',price_usd:1}]},products));
assert.throws(()=>validateReviewPreview({status:'PROPOSED_OWNER_REVIEW_ONLY',currency:'USD',offers:[privateRows[0],privateRows[0]]},products));

if(process.argv.includes('--built-review')){
 for(const p of products){
  const html=fs.readFileSync('dist/tours/2027-review/'+p.review_id+'/index.html','utf8');
  assert.equal((html.match(/data-package-option=/g)||[]).length,p.code==='WKND'?4:3);
  assert.match(html,/Choose your travel package/);
  assert.match(html,/Selection does not submit an inquiry or reserve a place/);
  if(process.env.AFGHANTOURS_2027_PRICE_PREVIEW_FILE) assert.match(html,/Proposed rate/);
 }
 const landing=fs.readFileSync('dist/tours/2027-review/weekend-in-kabul/index.html','utf8');
 assert.equal((landing.match(/data-package-option=/g)||[]).length,4);
}
if(process.argv.includes('--built-normal')){
 assert.ok(!fs.existsSync('dist/tours/2027-review/index.html'));
 assert.doesNotMatch(fs.readFileSync('dist/index.html','utf8'),/Choose your travel package|data-package-tier-picker|Proposed rate/);
}
console.log('Four Kabul weekend tiers; three other tour tiers; approved retail and protected-only proposed previews checked.');
