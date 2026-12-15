import {test,expect} from '@playwright/test';
import {explorer,tourMap} from './maplibre-helpers.mjs';
test('country selection changes scope and reset restores it',async({page})=>{
 const f=await explorer(page);await f.locator('#hub').selectOption('province-BMY');await expect(f.locator('#heading')).toContainText('Bamyan');await expect(f.locator('#scope')).toHaveText('Province');
 await f.locator('#hub').selectOption('region-central');await expect(f.locator('#scope')).toHaveText('Region');await f.locator('#reset').click();await expect(f.locator('#hub')).toHaveValue('country');
});
for(const [path,value]of [['/destinations/bamyan/','province-BMY'],['/regions/central/','region-central'],['/hubs/kabul-city/','KBLC']])test('published scope '+path,async({page})=>{
 const f=await explorer(page,path);await expect(f.locator('#hub')).toHaveValue(value);expect(await f.locator('.card').count()).toBeGreaterThan(0);await f.locator('#reset').click();await expect(f.locator('#hub')).toHaveValue(value);
});
test('tour day controls keep card and itinerary synchronized',async({page})=>{
 const root=await tourMap(page);await root.locator('[data-map-day="1"]').click();await expect(root.locator('.td-map-summary')).toContainText('Day 1');await expect(root.locator('[data-map-day="1"]')).toHaveAttribute('aria-pressed','true');expect(await root.locator('.td-map-entry').count()).toBeGreaterThan(0);
});
