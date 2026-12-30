import { test, expect } from '@playwright/test';
const reviewed=['weekend-in-kabul-spring','weekend-in-kabul-summer','weekend-in-kabul-autumn','weekend-in-kabul-winter','winter-circuit','afghanistan-discovery-tour-spring','summer-circuit','afghanistan-discovery-tour-fall','bamyan-skiing-tour','buzkashi-expedition','central-afghanistan-discovery'];
test.describe('protected itinerary review build',()=>{
 test.skip(process.env.AFGHANTOURS_2027_REVIEW!=='1','Run only against the protected review build.');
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
