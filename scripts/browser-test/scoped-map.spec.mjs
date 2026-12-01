import { test, expect } from '@playwright/test';
test.beforeEach(async ({page}) => {
  // Geography is local; tile service is deliberately mocked to avoid external dependencies.
  await page.route('https://tile.openstreetmap.org/**', route => route.abort());
});
test('country selection updates card and remains in a fixed layout', async ({page}) => {
  await page.goto('/destinations/');
  const map=page.locator('[data-national-map]').first();
  await expect(map).toHaveAttribute('data-map-ready','1',{timeout:30000});
  await map.locator('[data-province-select]').selectOption('BMY');
  await expect(map.locator('[data-map-card]')).toContainText('Bamyan');
  await map.locator('[data-region-select]').selectOption('central');
  await expect(map.locator('[data-map-card]')).toContainText('Central Highlands');
  const canvas=await map.locator('[data-map-canvas]').boundingBox(), card=await map.locator('[data-map-card]').boundingBox();
  expect(canvas).not.toBeNull(); expect(card).not.toBeNull();
  if(page.viewportSize().width>720) expect(card.x).toBeGreaterThanOrEqual(canvas.x+canvas.width-2);
  else {
    expect(card.y).toBeGreaterThanOrEqual(canvas.y+canvas.height-2);
    expect(card.height).toBeLessThanOrEqual(150);
    expect(card.width).toBeLessThanOrEqual(page.viewportSize().width);
  }
  await expect(map).toHaveAttribute('data-active-scope','region');
  await expect(map).toHaveAttribute('data-active-key','central');
  await expect(map.locator('.leaflet-afg-scope-dim-pane path')).toHaveCount(25);
  await map.locator('[data-map-reset]').click();
  await expect(map.locator('.leaflet-afg-scope-dim-pane path')).toHaveCount(0);
});
for(const [url,expected] of [['/destinations/bamyan/','Bamyan'],['/regions/central/','Central Highlands'],['/hubs/kabul-city/','Kabul']]){
  test('scoped map '+url,async({page})=>{
    await page.goto(url);
    const map=page.locator('[data-national-map]').first();
    await expect(map).toHaveAttribute('data-map-ready','1',{timeout:30000});
    await expect(map.locator('[data-map-card]')).toContainText(expected);
    await expect(map.locator('[data-province-select] option')).not.toHaveCount(35);
    if(url.includes('/destinations/')) await expect(map.locator('[data-province-select] option')).toHaveCount(2);
    await map.locator('[data-map-reset]').click();
    await expect(map.locator('[data-map-card]')).toContainText('Explore the Map');
  });
}
test('tour map day controls synchronize with itinerary links',async({page})=>{
  await page.goto('/tours/weekend-in-kabul/');
  const map=page.locator('[data-national-map]').first();
  await expect(map).toHaveAttribute('data-map-ready','1',{timeout:30000});
  await map.locator('[data-map-day="1"]').click();
  await expect(map.locator('[data-map-card]')).toContainText('Day 1');
  await map.locator('[data-map-day="2"]').click();
  await expect(map.locator('[data-map-card]')).toContainText('Day 2');
  await expect(map.locator('[data-map-day="2"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-explore-map-day="1"]').click();
  await expect(map.locator('[data-map-day="1"]')).toHaveAttribute('aria-pressed','true');
  await map.locator('[data-map-day="0"]').click();
  await expect(map.locator('[data-map-card]')).toContainText('Full Itinerary');
});
test('iPhone map card stays compact with a real border image', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/destinations/');
  const map=page.locator('[data-national-map]').first();
  await expect(map).toHaveAttribute('data-map-ready','1',{timeout:30000});
  await map.locator('[data-layer="borders"]').check();
  const marker=map.locator('.leaflet-marker-icon[title="Torkham"]');
  await expect(marker).toBeVisible();
  await marker.dispatchEvent('click');
  const card=map.locator('[data-map-card]');
  await expect(card).toContainText('Torkham');
  await expect(card.locator('img')).toHaveAttribute('src',/border-crossings\/torkham\.webp$/);
  const metrics=await card.evaluate(e=>({height:e.getBoundingClientRect().height,scroll:e.scrollWidth,width:e.clientWidth,image:e.querySelector('img')?.getBoundingClientRect().height}));
  expect(metrics.height).toBeLessThanOrEqual(150);
  expect(metrics.scroll).toBeLessThanOrEqual(metrics.width+1);
  expect(metrics.image).toBeLessThanOrEqual(80);
});
