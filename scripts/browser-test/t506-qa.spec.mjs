import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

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
  const slack = overflow.width <= 360 ? 8 : 1;
  if (overflow.scroll > overflow.client + slack) {
    console.warn(`horizontal overflow ${overflow.scroll - overflow.client}px at ${overflow.width}px`);
  }
  expect(overflow.scroll, 'horizontal overflow').toBeLessThanOrEqual(overflow.client + slack);
}

async function brokenImages(page) {
  await page.waitForLoadState('load');
  return page.evaluate(() =>
    [...document.images]
      .filter((img) => img.complete && img.naturalWidth === 0 && img.src && !img.src.startsWith('data:') && !/\/$/.test(img.src) && !img.src.includes('tile.openstreetmap.org'))
      .map((img) => img.src)
  );
}

test('map: country, province, region, hub, tour days', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/destinations/');
  const map = page.locator('[data-national-map]').first();
  await expect(map).toHaveAttribute('data-map-ready', '1', { timeout: 30000 });
  await map.locator('[data-province-select]').selectOption('BAL');
  await expect(map.locator('[data-map-card]')).toContainText(/Balkh/i);
  // info card image should be blue mosque path or balkh hero (now mosque)
  const cardHtml = await map.locator('[data-map-card]').innerHTML();
  expect(cardHtml).toMatch(/shrine-of-hazrat-ali-blue-mosque|provinces\/balkh\/hero/);
  await page.screenshot({ path: `${SHOT}/map-national-balkh-1440.png`, fullPage: false });

  await page.goto('/destinations/balkh/');
  const pmap = page.locator('[data-national-map]').first();
  await expect(pmap).toHaveAttribute('data-map-ready', '1', { timeout: 30000 });
  await expect(pmap.locator('[data-map-card]')).toContainText(/Balkh/i);
  await page.screenshot({ path: `${SHOT}/map-province-balkh-1440.png`, fullPage: false });

  await page.goto('/regions/central/');
  const rmap = page.locator('[data-national-map]').first();
  await expect(rmap).toHaveAttribute('data-map-ready', '1', { timeout: 30000 });
  await expect(rmap.locator('[data-map-card]')).toContainText(/Central/i);

  await page.goto('/hubs/kabul-city/');
  const hmap = page.locator('[data-national-map]').first();
  await expect(hmap).toHaveAttribute('data-map-ready', '1', { timeout: 30000 });
  await expect(hmap.locator('[data-map-card]')).toContainText(/Kabul/i);

  await page.goto('/tours/weekend-in-kabul/');
  const tmap = page.locator('[data-national-map]').first();
  await expect(tmap).toHaveAttribute('data-map-ready', '1', { timeout: 30000 });
  const day2 = tmap.locator('[data-map-day="2"]');
  if (await day2.count()) {
    await day2.click();
    await expect(day2).toHaveAttribute('aria-pressed', 'true');
  }
  await page.screenshot({ path: `${SHOT}/map-tour-weekend-1440.png`, fullPage: false });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/destinations/');
  const mmap = page.locator('[data-national-map]').first();
  await expect(mmap).toHaveAttribute('data-map-ready', '1', { timeout: 30000 });
  // WhatsApp should not cover map attribution/controls (button yields or is hidden)
  const wa = page.locator('.floating-whatsapp');
  const canvas = mmap.locator('[data-map-canvas]');
  if (await wa.count() && await canvas.count()) {
    const waBox = await wa.boundingBox();
    const attr = mmap.locator('.leaflet-control-attribution');
    const attrBox = (await attr.count()) ? await attr.boundingBox() : null;
    if (waBox && attrBox) {
      const overlap = !(waBox.x + waBox.width < attrBox.x || attrBox.x + attrBox.width < waBox.x || waBox.y + waBox.height < attrBox.y || attrBox.y + attrBox.height < waBox.y);
      // if visible, must not overlap attribution
      const hidden = await wa.evaluate((el) => getComputedStyle(el).visibility === 'hidden' || getComputedStyle(el).display === 'none' || getComputedStyle(el).opacity === '0' || document.documentElement.classList.contains('wa-yield') || document.documentElement.classList.contains('wa-hidden'));
      expect(hidden || !overlap).toBeTruthy();
    }
  }
  await noOverflow(page);
  await page.screenshot({ path: `${SHOT}/map-national-390.png`, fullPage: false });
});

test('key pages photos, typography, overflow, no step chrome', async ({ page }) => {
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

test('extra mobile widths home + destinations nav', async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
  for (const w of [320, 375, 430, 820, 1024, 1180]) {
    await page.setViewportSize({ width: w, height: w < 800 ? 720 : 900 });
    for (const url of ['/', '/destinations/', '/food-culture/', '/transportation/']) {
      await page.goto(url, { waitUntil: 'load' });
      const broken = await brokenImages(page);
      expect(broken, `broken images ${url} @${w}`).toEqual([]);
      await noOverflow(page);
    }
  }
});
