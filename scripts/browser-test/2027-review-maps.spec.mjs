import { test, expect } from '@playwright/test';
const reviewed=['weekend-in-kabul-spring','weekend-in-kabul-summer','weekend-in-kabul-autumn','weekend-in-kabul-winter','winter-circuit','afghanistan-discovery-tour-spring','summer-circuit','afghanistan-discovery-tour-fall','bamyan-skiing-tour','buzkashi-expedition','central-afghanistan-discovery'];
test.describe('protected itinerary review build',()=>{
 test.skip(process.env.AFGHANTOURS_2027_REVIEW!=='1','Run only against the protected review build.');
 test('one evergreen Kabul weekend card links to each seasonal itinerary',async({page})=>{
  await page.goto('/tours/2027-review/');
  const cards=page.locator('.program-card');
  await expect(cards).toHaveCount(8);
  await expect(cards.filter({has:page.getByRole('heading',{name:'Weekend in Kabul',exact:true})})).toHaveCount(1);
  await page.locator('[data-2027-variant="weekend-in-kabul"]').click();
  await expect(page.getByRole('heading',{name:'Weekend in Kabul',exact:true,level:1})).toBeVisible();
  for(const season of ['Spring','Summer','Autumn','Winter']){
   const picker=page.getByRole('navigation',{name:'Select Weekend in Kabul season'});
   await picker.getByRole('link',{name:new RegExp('^'+season)}).click();
   await expect(page.locator('.weekend-season-picker a[aria-current="page"]')).toContainText(season);
   await expect(page.locator('[data-2027-day]')).toHaveCount(3);
   await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  }
 });
 for(const slug of reviewed)test(slug+' retains the itinerary map and review guard without WebGL',async({page})=>{
  await page.route('**/maplibre-gl.js',route=>route.abort());
  await page.goto('/tours/2027-review/'+slug+'/');
  await expect(page.locator('.tour-detail')).toBeVisible();
  await expect(page.locator('.td-fallback-svg')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  await expect(page.locator('[data-map-day="1"]')).toBeEnabled();
  await page.locator('[data-explore-map-day="1"]').click();
  await expect(page.locator('.td-map-summary')).toContainText('Day 1');
  await expect(page.locator('text=This review does not accept reservations.')).toBeVisible();
 });
});

test('mobile MapLibre markers stay anchored to their projected coordinates',async({page})=>{
 test.skip(process.env.AFGHANTOURS_2027_REVIEW!=='1','Run only against the protected review build.');
 await page.setViewportSize({width:390,height:844});
 await page.goto('/tours/2027-review/afghanistan-discovery-tour-spring/');
 const root=page.locator('[data-maplibre-itinerary]');
 await expect(root).toHaveAttribute('data-itinerary-map-loaded','true',{timeout:20000});
 const pin=root.locator('.td-map-pin--custom');
 await expect(pin.first()).toBeVisible();
 const misaligned=await pin.evaluateAll(nodes=>nodes.filter(n=>getComputedStyle(n).position!=='absolute'||n.offsetLeft!==0||n.offsetTop!==0).map(n=>n.getAttribute('aria-label')));
 expect(misaligned).toEqual([]);
 await root.locator('[data-map-day="1"]').click();
 await expect(root.locator('.td-map-summary')).toContainText('Day 1');
 await root.locator('[data-itinerary-reset]').click();
 await expect(root.locator('.td-map-summary')).toContainText('Full itinerary');
});
