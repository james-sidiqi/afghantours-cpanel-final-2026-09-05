import { test, expect } from '@playwright/test';

for (const mode of ['destinations','experiences']) {
  test('local SVG remains interactive without WebGL: '+mode, async ({ page }) => {
    await page.route('**/maplibre-gl.js', route => route.abort());
    await page.goto('/maplibre-explorer/index.html?scope=country&mode='+mode);
    const svg=page.locator('#map .at-svg-map');
    await expect(svg).toBeVisible();
    await expect(page.locator('#map-status')).toContainText('Simplified interactive map');
    await expect(page.locator('#zoom-in')).toBeEnabled();
    await expect(svg.locator('path[role="button"]')).toHaveCount(34);
    const pin=svg.locator('[data-fallback-id]').first();
    await expect(pin).toBeVisible();
    const before=await svg.innerHTML();
    await page.locator('#zoom-in').click();
    expect(await svg.innerHTML()).not.toBe(before);
    await page.locator('#reset').click();
    await expect(page.locator('#hub')).toHaveValue('country');
    const province=svg.locator('path[role="button"]').first();
    await province.focus();
    await province.press('Enter');
    await expect(page.locator('#hub')).toHaveValue(/^province-/);
    await page.locator('#reset').click();
    await page.locator('#query').fill('no-such-location-test');
    await expect(page.locator('#empty')).toBeVisible();
    await expect(svg.locator('[data-fallback-id]')).toHaveCount(0);
    await expect(svg).toBeVisible();
  });
}

test('culinary experience planning and pending cultural locations remain distinct',async ({page})=>{
 await page.route('**/maplibre-gl.js',route=>route.abort());
 await page.goto('/maplibre-explorer/index.html?scope=country&mode=experiences');
 const filter=page.locator('#toggle-filters');
 if(await filter.isVisible()) await filter.click();
 if(!(await page.locator('.layer-options').getAttribute('open')!==null))await page.locator('.layer-options summary').click();
 await page.locator('#show-reference').uncheck();
 await page.locator('#category').selectOption('Culinary Experiences');
 await page.locator('#activity-select').selectOption('mansoor-kabob');
 await expect(page.locator('.card')).toContainText('Mansoor Kabob from Mazar-e-Sharif');
 await expect(page.locator('[data-fallback-id]')).toHaveCount(1);
 await page.locator('#category').selectOption('Cultural Experiences');
 await expect(page.locator('#activity-select')).toHaveValue('');
 await expect(page.locator('#activity-select option[value="mansoor-kabob"]')).toHaveCount(0);
 await expect(page.locator('[data-fallback-id]').first()).toBeVisible();
 await page.locator('#activity-select').selectOption('afghan-weddings');
 await expect(page.locator('#empty strong')).toHaveText('Location confirmation needed');
 await expect(page.locator('.pending-experience-link')).toContainText('Afghan Weddings');
 await expect(page.locator('#empty p')).not.toContainText('.csv');
});

test('activity selection exposes planning hubs and activity detail links', async ({page})=>{
 await page.route('**/maplibre-gl.js',route=>route.abort());
 await page.goto('/maplibre-explorer/index.html?scope=country&mode=experiences');
 await expect(page.locator('.card[data-id^="PLAN-HUB-"]')).toHaveCount(8);
 if(await page.locator('#toggle-filters').isVisible())await page.locator('#toggle-filters').click();
 await expect(page.locator('.card[data-id="PLAN-HUB-KBLC"] a[href$="/activities/cycling/"]')).toHaveCount(1);
 if(!(await page.locator('.layer-options').getAttribute('open')!==null))await page.locator('.layer-options summary').click();
 await page.locator('#show-reference').uncheck();
 await page.locator('#activity-select').selectOption('cycling');
 await expect(page.locator('.card')).toHaveCount(1);
 await expect(page.locator('.card')).toContainText('Planning base, not a fixed venue');
 await expect(page.locator('.card a[href$="/activities/cycling/"]')).toHaveCount(1);
 await page.locator('#activity-select').selectOption('birding');
 await expect(page.locator('.pending-experience-link')).toHaveAttribute('href',/\/activities\/birding\//);
 await expect(page.locator('.card')).toHaveCount(0);
});

test('activity page opens a scoped map for cycling', async ({page})=>{
 await page.route('**/maplibre-gl.js',route=>route.abort());
 await page.goto('/activities/cycling/');
 const frame=page.frameLocator('#activity-map iframe');
 await expect(frame.locator('#activity-select')).toHaveValue('cycling');
 await expect(frame.locator('.card')).toHaveCount(1);
 await expect(frame.locator('.card')).toContainText('Kabul City');
});

test('tour itinerary fallback uses current verified stop cards without WebGL',async({page})=>{
 await page.route('**/maplibre-gl.js',route=>route.abort());
 await page.goto('/tours/bamyan-skiing-tour/');
 await expect(page.locator('.td-fallback-svg')).toBeVisible();
 await expect(page.locator('[data-map-day="1"]')).toBeEnabled();
 await page.locator('[data-map-day="1"]').click();
 await expect(page.locator('.td-map-summary')).toContainText('Day 1');
 await expect(page.locator('.td-fallback-svg')).toBeVisible();
});

test('fallback retains real roads, airports and borders plus selectable experience categories', async ({page})=>{
 await page.route('**/maplibre-gl.js',route=>route.abort());
 await page.goto('/maplibre-explorer/index.html?scope=country&mode=experiences');
 await expect(page.locator('[data-map-layer="roads"] path').first()).toBeVisible({timeout:20000});
 if(await page.locator('#toggle-filters').isVisible())await page.locator('#toggle-filters').click();
 await expect(page.locator('#show-reference')).toBeChecked();
 await expect(page.locator('.card').filter({hasText:'Kabul International Airport'})).toHaveCount(1);
 await expect(page.locator('.card').filter({hasText:'Torkham'})).toHaveCount(1);
 await page.locator('.layer-options summary').click();
 await page.locator('#show-roads').uncheck();
 await expect(page.locator('[data-map-layer="roads"]')).toHaveCount(0);
 await page.locator('#show-tracks').check();
 await expect(page.locator('[data-map-layer="tracks"] path').first()).toBeVisible({timeout:20000});
 await page.locator('#show-reference').uncheck();
 await expect(page.locator('.card').filter({hasText:'Kabul International Airport'})).toHaveCount(0);
 await expect(page.locator('.card').filter({hasText:'Torkham'})).toHaveCount(0);
});
test('experience badges have corresponding WebP icon and working detail links',async({page})=>{
 await page.goto('/experiences/');
 const badges=page.locator('.experience-links a');
 await expect(badges).toHaveCount(20);
 for(const badge of await badges.all()){
  await expect(badge.locator('img')).toHaveCount(1);
  expect(await badge.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBeTruthy();
 }
});

test('country, province and road clips share one exact outline when zoomed', async ({page})=>{
 await page.route('**/maplibre-gl.js',route=>route.abort());
 await page.goto('/maplibre-explorer/index.html?scope=country&mode=experiences');
 const svg=page.locator('#map .at-svg-map');
 await expect(svg.locator('[data-province-layer] path')).toHaveCount(34);
 for(const scope of ['country','province-BDK','province-BDG','KBLC']){
  await page.locator('#hub').selectOption(scope);
  await expect(svg.locator('[data-province-layer] path')).toHaveCount(34);
  await expect(svg.locator('[data-map-layer="roads"]')).toHaveCount(1);
  const footprint=await svg.locator('[data-country-footprint]').getAttribute('d');
  expect(footprint).toBe(await svg.locator('#fallback-country-clip path').getAttribute('d'));
  expect(footprint).toBe(await svg.locator('[data-country-border]').getAttribute('d'));
  expect(footprint.match(/L/g).length).toBeLessThan(1000);
  expect(await svg.locator('[data-province-layer]').getAttribute('clip-path')).toBe('url(#fallback-country-clip)');
  if(scope!=='country')await expect(svg.locator('[data-country-footprint]')).toHaveAttribute('fill','#9faaa5');
 }
});

test('sidebar selections and map pins open the same linked context card', async ({page})=>{
 await page.route('**/maplibre-gl.js',route=>route.abort());
 await page.goto('/maplibre-explorer/index.html?scope=country&mode=experiences');
 const sidebar=page.locator('.card[data-id="MAZA"]');
 await sidebar.locator('.card-select').click();
 const popup=page.locator('.map-place-card[data-place-id="MAZA"]');
 await expect(popup).toBeVisible();
 const leftLink=sidebar.locator('a.place-link');
 await expect(popup.locator('a.map-place-body')).toHaveAttribute('href',await leftLink.getAttribute('href'));
 await expect(popup.locator('a.map-place-body')).toHaveAttribute('target','_blank');
 await expect(page.locator('[data-fallback-id="MAZA"]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.map-card-leader')).toBeVisible();
 await page.locator('[data-fallback-id="ISQB"]').focus();
 await page.locator('[data-fallback-id="ISQB"]').press('Enter');
 await expect(page.locator('.map-place-card[data-place-id="ISQB"] a.map-place-body')).toHaveAttribute('href',/\/border-crossings\/islam-qala\//);
 await expect(page.locator('.card[data-id="ISQB"]')).toHaveClass(/active/);
 await page.getByRole('button',{name:'Close map card'}).click();
 await expect(page.locator('.map-place-card')).toHaveCount(0);
});
