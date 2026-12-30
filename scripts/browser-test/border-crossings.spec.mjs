import { test, expect } from '@playwright/test';

const pinnedSlugs = ['torkham','spin-boldak-wesh','islam-qala','torghundi','aqina','hairatan','sher-khan-bandar','ishkashim-crossing'];
const crossingSlugs = [...pinnedSlugs,'ghulam-khan'];

test('all nine catalogued border guides are reachable and reference-only', async ({page})=>{
  await page.goto('/border-crossings/');
  const cards=page.locator('.bc-index-card');
  await expect(cards).toHaveCount(9);
  for(const slug of crossingSlugs){
    await expect(page.locator(`a.bc-index-card[href="/border-crossings/${slug}/"]`)).toHaveCount(1);
    const response=await page.goto(`/border-crossings/${slug}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('article[data-border-crossing] h1')).toHaveCount(1);
    await expect(page.locator('.bc-facts dt')).toHaveCount(4);
    await expect(page.locator('.bc-notice')).toContainText('Confirmation required');
    await expect(page.locator('.bc-notice')).toContainText('not confirmation');
    await expect(page.locator('.bc-step')).toHaveCount(4);
    await expect(page.locator('.bc-cta a[href^="/contact/?"]')).toHaveCount(1);
    const map=page.locator('.bc-hero-copy a[href^="/maplibre-explorer/"]');
    const code=await page.locator('article[data-border-crossing]').getAttribute('data-border-crossing');
    if(slug==='ghulam-khan'){
      expect(new URL(await map.getAttribute('href'),'https://example.test').searchParams.get('scope')).toBe('province-KHT');
      await expect(page.locator('.bc-coordinates')).toContainText('Pending location verification');
    }else expect(new URL(await map.getAttribute('href'),'https://example.test').searchParams.get('place')).toBe(code);
    for(const viewport of [{width:390,height:844},{width:820,height:1024},{width:1440,height:900}]){
      await page.setViewportSize(viewport);
      expect(await page.locator('body').evaluate(body=>body.scrollWidth)).toBeLessThanOrEqual(viewport.width+1);
      await expect(page.locator('.bc-hero-copy h1')).toBeVisible();
    }
    await page.goto('/border-crossings/');
  }
});

test('all eight reference pins have crossing guide destinations', async({page})=>{
  await page.route('**/maplibre-gl.js',route=>route.abort());
  await page.goto('/maplibre-explorer/index.html?scope=country&mode=experiences');
  const browserCatalog=await page.evaluate(()=>window.afghanToursCatalog.points.filter(p=>p.kind==='border').map(p=>({url:p.url,referenceOnly:p.referenceOnly})));
  expect(browserCatalog).toHaveLength(8);
  expect(browserCatalog.every(p=>p.referenceOnly)).toBe(true);
  expect(browserCatalog.map(p=>p.url).sort()).toEqual(pinnedSlugs.map(slug=>`/border-crossings/${slug}/`).sort());
});

test('border index shows an original branded map and interactive map link', async ({page})=>{
  await page.goto('/border-crossings/');
  const figure = page.locator('.bc-map-figure');
  await expect(figure).toBeVisible();
  await expect(figure.locator('img')).toHaveAttribute('alt', /AfghanTours reference map.*Torkham.*Ishkashim/);
  await expect(figure.locator('img')).toHaveJSProperty('naturalWidth', 2000);
  await expect(figure.locator('img')).toHaveJSProperty('naturalHeight', 1280);
  await expect(figure.locator('figcaption')).toContainText('geoBoundaries');
  await expect(figure.locator('figcaption')).toContainText('CC BY 4.0');
  await expect(figure.getByRole('link', { name: /open full-size image/i })).toHaveAttribute('target','_blank');
  await expect(figure.getByRole('link', { name: /explore interactive map/i })).toHaveAttribute('href','/maplibre-explorer/index.html?scope=country&mode=experiences');
  await expect(page.locator('.bc-index-card')).toHaveCount(9);
  expect(await page.locator('body').evaluate(body=>body.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width + 1);
});
