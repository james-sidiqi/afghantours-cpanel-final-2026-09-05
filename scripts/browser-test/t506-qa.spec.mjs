import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {explorer,tourMap} from './maplibre-helpers.mjs';

const SHOT = '/workspace/release-integration-20261130-screenshots/t506u';
fs.mkdirSync(SHOT, { recursive: true });

const KEY = [
  '/',
  '/destinations/balkh/',
  '/destinations/',
  '/cultural-experiences/kuchi-nomads/',
  '/cultural-experiences/glassblowers-of-herat/',
  '/cultural-experiences/istalif-pottery/',
  '/food-culture/',
  '/food-culture/produce/jalalabad-sugarcane/',
  '/activities/',
  '/activities/fishing/',
  '/about/',
  '/contact/',
  '/safety/',
  '/visa-entry/',
  '/transportation/',
  '/hubs/mazar-e-sharif/',
  '/regions/central/',
  '/hubs/kabul-city/',
  '/tours/weekend-in-kabul/',
];

async function noOverflow(page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return { scroll: doc.scrollWidth, client: doc.clientWidth, width: window.innerWidth };
  });
  expect(overflow.scroll, `horizontal overflow at ${overflow.width}px (scroll ${overflow.scroll} vs client ${overflow.client})`).toBe(overflow.client);
}

async function brokenImages(page) {
  await page.waitForLoadState('load');
  return page.evaluate(() =>
    [...document.images]
      .filter((img) => img.complete && img.naturalWidth === 0 && img.src && !img.src.startsWith('data:') && !/\/$/.test(img.src) && !img.src.includes('tile.openstreetmap.org'))
      .map((img) => img.src)
  );
}

test('map: published explorer scopes and tour days', async ({page}) => {
  const f=await explorer(page);await f.locator('#hub').selectOption('province-BMY');await expect(f.locator('#heading')).toContainText('Bamyan');
  await f.locator('#hub').selectOption('region-CENTRAL');await expect(f.locator('#scope')).toHaveText('Region');await f.locator('#hub').selectOption('KBLC');await expect(f.locator('#heading')).toContainText('Kabul');
  const root=await tourMap(page);await root.locator('[data-map-day="1"]').click();await expect(root.locator('.td-map-summary')).toContainText('Day 1');
});

test('key pages photos, typography, overflow, no step chrome', async ({ page }) => {
  test.setTimeout(180000);
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
  const viewports = [
    { w: 390, h: 844 },
    { w: 768, h: 1024 },
    { w: 1440, h: 1000 },
  ];
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    for (const url of KEY) {
      const res = await page.goto(url, { waitUntil: 'load' });
      expect(res && res.status(), url).toBeLessThan(400);
      const broken = await brokenImages(page);
      expect(broken, `broken images on ${url} @${vp.w}`).toEqual([]);
      const html = await page.content();
      expect(html).not.toContain('medical-and-insurance.webp');
      expect(html).not.toMatch(/glassblowers-of-herat\/gallery\/gallery-03/);
      if (url === '/visa-entry/' || url === '/transportation/') {
        expect(html).not.toMatch(/Step\s+[0-9]/);
      }
      await noOverflow(page);
    }
  }
  // screenshot key states at 1440 and 390
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [url, name] of [
    ['/destinations/balkh/', 'balkh-hero'],
    ['/cultural-experiences/glassblowers-of-herat/', 'glass-hero'],
    ['/cultural-experiences/kuchi-nomads/', 'kuchi-hero'],
    ['/cultural-experiences/istalif-pottery/', 'istalif-hero'],
    ['/food-culture/produce/jalalabad-sugarcane/', 'sugarcane'],
    ['/activities/', 'activities-hero'],
    ['/about/', 'about'],
    ['/safety/', 'safety'],
    ['/visa-entry/', 'visa'],
    ['/activities/fishing/', 'fishing'],
    ['/contact/', 'contact'],
  ]) {
    await page.goto(url);
    await page.screenshot({ path: `${SHOT}/${name}-1440.png`, fullPage: false });
  }
  await page.goto('/food-culture/');
  const produce = page.locator('#produce, [id*="produce"]').first();
  if (await produce.count()) await produce.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOT}/food-produce-1440.png`, fullPage: false });

  await page.setViewportSize({ width: 390, height: 844 });
  for (const [url, name] of [
    ['/destinations/balkh/', 'balkh-hero'],
    ['/food-culture/produce/jalalabad-sugarcane/', 'sugarcane'],
    ['/activities/', 'activities-hero'],
    ['/visa-entry/', 'visa'],
    ['/', 'home'],
  ]) {
    await page.goto(url);
    await noOverflow(page);
    await page.screenshot({ path: `${SHOT}/${name}-390.png`, fullPage: false });
  }
});

// Isolate each viewport so a navigation failure does not mask the other widths.
for (const w of [320, 375, 430, 820, 1024, 1180]) {
  test(`home and destination navigation at ${w}px`, async ({ page }) => {
    await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
    await page.setViewportSize({ width: w, height: w < 800 ? 720 : 900 });
    for (const url of ['/', '/destinations/', '/food-culture/', '/transportation/']) {
      await page.goto(url, { waitUntil: 'load' });
      const broken = await brokenImages(page);
      expect(broken, `broken images ${url} @${w}`).toEqual([]);
      await noOverflow(page);
    }
  });
}
