import {expect} from '@playwright/test';
export async function explorer(page,path='/destinations/'){
 await page.goto(path,{waitUntil:'domcontentloaded'});
 const frame=page.frameLocator('iframe[data-afghantours-map-frame]').first();
 await expect(frame.locator('.pin').first()).toBeVisible({timeout:30000});
 return frame;
}
export async function tourMap(page){
 await page.goto('/tours/weekend-in-kabul/',{waitUntil:'domcontentloaded'});
 const root=page.locator('[data-maplibre-itinerary]').first();
 await expect(root.locator('.td-map-pin').first()).toBeVisible({timeout:30000});
 return root;
}
