import { test, expect } from '@playwright/test';

const PAGES = [
  '/',
  '/destinations/',
  '/destinations/balkh/',
  '/destinations/bamyan/',
  '/food-culture/',
  '/transportation/',
  '/activities/',
  '/about/',
  '/contact/',
  '/visa-entry/',
  '/hubs/',
  '/hubs/kabul-city/',
  '/tours/',
  '/tours/weekend-in-kabul/',
  '/regions/central/',
  '/safety/',
  '/cultural-experiences/istalif-pottery/',
];

async function noOverflow(page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return { scroll: doc.scrollWidth, client: doc.clientWidth, width: window.innerWidth };
  });
  expect(
    overflow.scroll,
    `horizontal overflow at ${overflow.width}px (scroll ${overflow.scroll} vs client ${overflow.client})`,
  ).toBe(overflow.client);
}

test('strict no horizontal overflow at 320 and 375', async ({ page }) => {
  test.setTimeout(120000);
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 720 });
    for (const url of PAGES) {
      const res = await page.goto(url, { waitUntil: 'load' });
      expect(res && res.status(), url).toBeLessThan(400);
      await noOverflow(page);
    }
  }
});
