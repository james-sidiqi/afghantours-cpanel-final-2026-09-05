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
  else expect(card.y).toBeLessThan(canvas.y+canvas.height);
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