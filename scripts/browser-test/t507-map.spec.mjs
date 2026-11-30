import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const SHOT = '/workspace/release-integration-20261130-screenshots/t507u/maps';
fs.mkdirSync(SHOT, { recursive: true });

// Direct paths in the local staging build (one example of each scope).
export const MAP_EXAMPLES = {
  national: '/destinations/',
  province: '/destinations/bamyan/',
  region: '/regions/central/',
  hub: '/hubs/kabul-city/',
  tour: '/tours/weekend-in-kabul/',
};

async function ready(page, url) {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
  const res = await page.goto(url, { waitUntil: 'load' });
  expect(res && res.status(), url).toBeLessThan(400);
  const map = page.locator('[data-national-map]').first();
  await expect(map).toHaveAttribute('data-map-ready', '1', { timeout: 30000 });
  return map;
}

function fills(page, map) {
  return map.locator('[data-map-canvas] path.leaflet-interactive, .leaflet-overlay-pane path').evaluateAll((nodes) =>
    nodes.map((n) => ({
      fill: n.getAttribute('fill') || '',
      stroke: n.getAttribute('stroke') || '',
      opacity: n.getAttribute('fill-opacity') || n.style.fillOpacity || '',
    })),
  );
}

test('desktop side panel on national, province, region, hub, tour maps @820', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  for (const [kind, url] of Object.entries(MAP_EXAMPLES)) {
    const map = await ready(page, url);
    const canvas = await map.locator('[data-map-canvas]').boundingBox();
    const card = await map.locator('[data-map-card]').boundingBox();
    expect(canvas, `${kind} canvas`).not.toBeNull();
    expect(card, `${kind} side panel`).not.toBeNull();
    // Side panel sits to the right of the canvas on desktop (split layout).
    expect(card.x, `${kind} side panel to the right of the canvas`).toBeGreaterThanOrEqual(canvas.x + canvas.width - 4);
    await page.screenshot({ path: `${SHOT}/${kind}-820.png`, fullPage: false });
  }
});

test('province highlight and grey-out on a province map', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  const map = await ready(page, MAP_EXAMPLES.province);
  await expect(map.locator('[data-map-card]')).toContainText('Bamyan');
  const styles = await page.evaluate(() => {
    const paths = [...document.querySelectorAll('[data-national-map] .leaflet-overlay-pane path')];
    const fills = paths.map((p) => (p.getAttribute('fill') || '').toLowerCase());
    return {
      count: fills.length,
      grey: fills.filter((f) => f === '#686b6d').length,
      active: fills.filter((f) => f && f !== '#686b6d' && f !== 'none').length,
      sample: [...new Set(fills)].slice(0, 8),
    };
  });
  expect(styles.count, 'province polygons present').toBeGreaterThan(10);
  expect(styles.grey, 'out-of-scope provinces greyed out').toBeGreaterThan(10);
  expect(styles.active, 'in-scope province highlighted').toBeGreaterThan(0);
});

test('region filtering greys out other provinces and updates the card', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  const map = await ready(page, MAP_EXAMPLES.region);
  await expect(map.locator('[data-map-card]')).toContainText(/Central/i);
  const styles = await page.evaluate(() => {
    const paths = [...document.querySelectorAll('[data-national-map] .leaflet-overlay-pane path')];
    const fills = paths.map((p) => (p.getAttribute('fill') || '').toLowerCase());
    return { grey: fills.filter((f) => f === '#686b6d').length, active: fills.filter((f) => f && f !== '#686b6d' && f !== 'none').length };
  });
  expect(styles.grey, 'provinces outside the region greyed out').toBeGreaterThan(5);
  expect(styles.active, 'region provinces remain highlighted').toBeGreaterThan(1);

  // National map: region select filters the card.
  const national = await ready(page, MAP_EXAMPLES.national);
  await national.locator('[data-region-select]').selectOption('central');
  await expect(national.locator('[data-map-card]')).toContainText(/Central/i);
  const options = await national.locator('[data-province-select] option').count();
  // After a region is chosen the province list should not still be the full 35-province set (includes the blank option).
  expect(options).toBeLessThan(36);
});

test('hub coverage lists the hub and its attractions', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  const map = await ready(page, MAP_EXAMPLES.hub);
  const card = map.locator('[data-map-card]');
  await expect(card).toContainText(/Kabul/i);
  const placeCount = await card.locator('.afg-map-card__places button, .afg-map-card__places a').count();
  const markerCount = await page.locator('[data-national-map] .afg-map-icon, [data-national-map] .leaflet-marker-icon').count();
  expect(placeCount + markerCount, 'hub attractions or markers present').toBeGreaterThan(0);
});

test('tour itinerary day controls synchronize with the map card', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  const map = await ready(page, MAP_EXAMPLES.tour);
  await map.locator('[data-map-day="1"]').click();
  await expect(map.locator('[data-map-card]')).toContainText('Day 1');
  await map.locator('[data-map-day="2"]').click();
  await expect(map.locator('[data-map-card]')).toContainText('Day 2');
  await expect(map.locator('[data-map-day="2"]')).toHaveAttribute('aria-pressed', 'true');
  const explore = page.locator('[data-explore-map-day="1"]');
  if (await explore.count()) {
    await explore.click();
    await expect(map.locator('[data-map-day="1"]')).toHaveAttribute('aria-pressed', 'true');
  }
  await map.locator('[data-map-day="0"]').click();
  await expect(map.locator('[data-map-card]')).toContainText(/Full Itinerary|Weekend/i);
});

test('culinary, cultural and activity markers can be shown', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  const map = await ready(page, MAP_EXAMPLES.national);
  const experiences = map.locator('[data-layer="experiences"]');
  if (await experiences.count()) {
    await experiences.check();
    const icons = await page.locator('[data-national-map] .leaflet-marker-icon, [data-national-map] .afg-map-icon').count();
    expect(icons, 'experience/activity markers after enabling the layer').toBeGreaterThan(0);
  }
  const activity = map.locator('[data-activity-select]');
  if (await activity.count()) {
    const values = await activity.locator('option').evaluateAll((opts) => opts.map((o) => o.value).filter(Boolean));
    const skiing = values.find((v) => /ski/i.test(v)) || values[0];
    if (skiing) {
      await activity.selectOption(skiing);
      await expect(map.locator('[data-activity-status]')).not.toHaveText(/Choose an activity/i);
    }
  }
  // Attractions layer (cultural sites) stays on by default on the national map.
  const attractions = map.locator('[data-layer="attractions"]');
  if (await attractions.count()) {
    await attractions.check();
  }
  const anyMarkers = await page.locator('[data-national-map] .leaflet-marker-icon, [data-national-map] .afg-map-icon').count();
  expect(anyMarkers, 'markers visible for attractions or experiences').toBeGreaterThan(0);
});

test('hero, thumb and map-card photograph stay consistent on Balkh', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1100 });
  const map = await ready(page, '/destinations/balkh/');
  const heroSrc = await page.locator('img').evaluateAll((imgs) =>
    imgs.map((i) => i.getAttribute('src') || '').filter((s) => /balkh|blue-mosque|hazrat-ali/i.test(s)),
  );
  const cardImg = map.locator('[data-map-card] img');
  await expect(cardImg.first()).toBeVisible({ timeout: 10000 });
  const cardSrc = await cardImg.first().getAttribute('src');
  expect(cardSrc, 'map card has a photograph').toBeTruthy();
  const ok = /balkh|blue-mosque|hazrat-ali/i.test(cardSrc || '') || heroSrc.some((s) => s === cardSrc);
  expect(ok, `map card src ${cardSrc} should match the Blue Mosque / Balkh hero family (heroes: ${heroSrc.slice(0, 4)})`).toBeTruthy();
});

test('mobile drawer, zoom, pan and marker selection at 390 and 820', async ({ page }) => {
  for (const width of [390, 820]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1100 });
    const map = await ready(page, MAP_EXAMPLES.national);
    const canvas = await map.locator('[data-map-canvas]').boundingBox();
    const card = await map.locator('[data-map-card]').boundingBox();
    expect(canvas).not.toBeNull();
    expect(card).not.toBeNull();
    if (width === 390) {
      // Bottom drawer: card sits over the lower part of the canvas, not in a right-hand column.
      expect(card.y, 'mobile drawer sits toward the bottom of the map').toBeGreaterThan(canvas.y + canvas.height * 0.35);
      expect(card.x, 'mobile drawer is not a right-hand column').toBeLessThan(canvas.x + 40);
    } else {
      expect(card.x, 'desktop / 820 side panel is to the right').toBeGreaterThanOrEqual(canvas.x + canvas.width - 4);
    }

    const before = await page.evaluate(() => {
      const el = document.querySelector('[data-map-canvas]');
      const leaflet = el && el._leaflet_id;
      const mapInst = el && window.L && Object.values((window.L && window.L.Map && []) || []);
      return { zoom: el?.__leafletZoom || null };
    });
    // Zoom via Leaflet controls and pan by dragging the canvas.
    const zoomIn = map.locator('.leaflet-control-zoom-in');
    if (await zoomIn.count()) {
      await zoomIn.click();
      await page.waitForTimeout(300);
    }
    const box = await map.locator('[data-map-canvas]').boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5 - 80, box.y + box.height * 0.5 - 40);
    await page.mouse.up();

    // Marker or province selection updates the information card.
    await map.locator('[data-province-select]').selectOption('BMY');
    await expect(map.locator('[data-map-card]')).toContainText('Bamyan');
    await page.screenshot({ path: `${SHOT}/national-select-${width}.png`, fullPage: false });
  }
});
