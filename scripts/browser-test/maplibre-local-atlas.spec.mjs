import { test, expect } from '@playwright/test';

test('MapLibre atlas boots entirely from local data and shares boundary geometry', async ({page})=>{
 const external=[];
 await page.route('https://tiles.openfreemap.org/**',r=>{external.push(r.request().url());return r.abort();});
 await page.goto('/maplibre-explorer/index.html?mode=experiences&scope=country');
 await expect(page.locator('#map')).toHaveAttribute('data-map-renderer','maplibre',{timeout:20000});
 await expect(page.locator('.pin')).toHaveCount(24);
 await page.waitForFunction(()=>typeof map!=='undefined'&&map.getLayer('main-roads'));
 expect(await page.evaluate(()=>map.getStyle().sources['national-footprint'].data.geometry.coordinates[0].length)).toBeLessThan(1000);
 await page.locator('#hub').selectOption('province-BDG');
 expect(JSON.stringify(await page.evaluate(()=>map.getFilter('outside-scope')))).toContain('BDG');
 await page.locator('#reset').click();
 await page.locator('.card[data-id="ISQB"] .card-select').click();
 await expect(page.locator('.map-place-card[data-place-id="ISQB"] a.map-place-body')).toHaveAttribute('href',/\/border-crossings\/islam-qala\//);
 await expect(page.locator('.map-place-card[data-place-id="ISQB"] a.map-place-body')).toHaveAttribute('target','_blank');
 await page.locator('.map-place-close').click();
 await page.locator('.layer-options summary').click();
 await page.locator('#show-tracks').check();
 await page.waitForFunction(()=>map.getLayer('reference-tracks'));
 expect(await page.evaluate(()=>map.getStyle().layers.findIndex(l=>l.id==='reference-tracks')<map.getStyle().layers.findIndex(l=>l.id==='afghan-outside'))).toBeTruthy();
 await page.locator('#reset').click();
 await expect(page.locator('#show-tracks')).not.toBeChecked();
 expect(external).toEqual([]);
});

for(const fallback of [false,true]){
 test('itinerary photo cards remain linked and zoomable: '+(fallback?'SVG':'MapLibre'),async({page})=>{
  if(fallback)await page.route('**/maplibre-gl.js',r=>r.abort());
  await page.goto('/tours/bamyan-skiing-tour/');
  const root=page.locator('[data-maplibre-itinerary]');
  await expect(root).toHaveAttribute('data-itinerary-map-loaded',fallback?'fallback':'true',{timeout:20000});
  await root.locator('[data-map-day="1"]').click();
  await root.locator('.td-map-entry button').first().click();
  await expect(root.locator('.td-map-popup')).toBeVisible();
  const href=root.locator('.td-map-entry.is-picked a');
  if(await href.count()){
   await expect(root.locator('.td-map-popup a')).toHaveAttribute('href',await href.getAttribute('href'));
   await expect(root.locator('.td-map-popup a')).toHaveAttribute('target','_blank');
  }
  await root.getByRole('button',{name:'Close map card'}).click();
  await expect(root.locator('.td-map-popup')).toHaveCount(0);
  if(fallback)await root.getByRole('button',{name:'Zoom in',exact:true}).click();
  await root.locator('[data-itinerary-reset]').click();
  await expect(root.locator('.td-map-summary')).toContainText('Full itinerary');
  if(fallback)await expect(root.locator('.td-fallback-svg [data-td-route-kind]').first()).toBeVisible();
 });
}
