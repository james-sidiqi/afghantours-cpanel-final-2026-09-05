import {test,expect} from '@playwright/test';
import {explorer,tourMap} from './maplibre-helpers.mjs';
test('desktop map keeps its photo panel inside the viewport at 820',async({page})=>{
 await page.setViewportSize({width:820,height:1100});const f=await explorer(page);const box=await f.locator('.discovery').boundingBox();expect(box).not.toBeNull();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.width).toBeLessThanOrEqual(410);const canvas=await f.locator('.map-zone').boundingBox();expect(canvas.x).toBeGreaterThanOrEqual(box.x+box.width-2);expect(canvas.x+canvas.width).toBeLessThanOrEqual(821);
});
test('province mask uses the reviewed province layer',async({page})=>{
 const f=await explorer(page,'/destinations/bamyan/');await expect(f.locator('#hub')).toHaveValue('province-BMY');const iframe=page.frames().find(x=>x.url().includes('/maplibre-explorer/'));
 await iframe.waitForFunction(()=>typeof map!=='undefined'&&map.getLayer('outside-scope'));
 const filter=await iframe.evaluate(()=>map.getFilter('outside-scope'));expect(JSON.stringify(filter)).toContain('BMY');expect(await iframe.evaluate(()=>map.getPaintProperty('outside-scope','fill-opacity'))).toBeGreaterThan(.8);
});
test('region selection applies its province codes',async({page})=>{
 const f=await explorer(page,'/regions/central/');await expect(f.locator('#hub')).toHaveValue('region-CENTRAL');expect(await f.locator('.card').count()).toBeGreaterThan(1);
 const iframe=page.frames().find(x=>x.url().includes('/maplibre-explorer/'));await iframe.waitForFunction(()=>typeof map!=='undefined'&&map.getLayer('outside-scope'));const filter=await iframe.evaluate(()=>map.getFilter('outside-scope'));expect(JSON.stringify(filter)).toContain('BMY');
});
test('hub cards and markers select the same published attraction',async({page})=>{
 const f=await explorer(page,'/hubs/kabul-city/');await f.locator('.card[data-id="KBL-001"] .card-select').click();await expect(f.locator('.card.active')).toHaveAttribute('data-id','KBL-001');await expect(f.locator('.pin[aria-pressed="true"]')).toHaveCount(1);
});
test('tour full itinerary and day view can be restored',async({page})=>{
 const root=await tourMap(page);await root.locator('[data-map-day="1"]').click();await expect(root.locator('.td-map-summary')).toContainText('Day 1');await root.locator('[data-map-day="0"]').click();await expect(root.locator('.td-map-summary')).toContainText('Full itinerary');
});
test('experience coverage never maps planning hubs as venues',async({page})=>{
 await page.goto('/maplibre-explorer/index.html?mode=experiences');await expect(page.locator('.pin')).toHaveCount(24,{timeout:30000});if(await page.locator('#toggle-filters').isVisible())await page.locator('#toggle-filters').click();await page.locator('.layer-options summary').click();await page.locator('#show-reference').uncheck();await page.selectOption('#activity-select','hiking');await expect(page.locator('.pin')).toHaveCount(8);await expect(page.locator('#activity-note')).toContainText('planning bases');await page.selectOption('#activity-select','skiing');await expect(page.locator('.pin')).toHaveCount(3);
});
test('Balkh map card has a working photograph and canonical place link',async({page})=>{
 const f=await explorer(page,'/destinations/balkh/');const card=f.locator('.card[data-id="BAL-002"]');await expect(card).toHaveCount(1);await expect(card.locator('a')).toHaveAttribute('href',/\/attractions\/ancient-city-of-balkh\//);const image=card.locator('img');await image.scrollIntoViewIfNeeded();await expect.poll(()=>image.evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
});
test('mobile filters, zoom and marker-card synchronization remain usable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/maplibre-explorer/index.html?mode=experiences');await expect(page.locator('.pin')).toHaveCount(24,{timeout:30000});await page.locator('#toggle-filters').click();await page.locator('.layer-options summary').click();await page.locator('#show-reference').uncheck();await page.selectOption('#category','Cultural Experiences');await expect(page.locator('.pin')).toHaveCount(5);await page.selectOption('#activity-select','buzkashi');await page.fill('#query','Kabul');await expect(page.locator('.pin')).toHaveCount(1);await page.locator('.pin').click();await expect(page.locator('.card.active')).toHaveAttribute('data-id','CUL-BUZ-KBL');await page.locator('#zoom-in').click();await expect(page.locator('.pin[aria-pressed="true"] img')).toHaveCSS('width','42px');
});
