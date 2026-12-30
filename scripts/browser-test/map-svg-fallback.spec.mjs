import { test, expect } from '@playwright/test';

for (const mode of ['destinations','experiences']) {
  test('local SVG remains interactive without WebGL: '+mode, async ({ page }) => {
    await page.route('**/maplibre-gl.js', route => route.abort());
    await page.goto('/maplibre-explorer/index.html?scope=country&mode='+mode);
    const svg=page.locator('#map .at-svg-map');
    await expect(svg).toBeVisible();
    await expect(page.locator('#map-status')).toContainText('Simplified interactive map');
    await expect(page.locator('#zoom-in')).toBeEnabled();
    await expect(svg.locator('path[role="button"]')).toHaveCount(34);
    const pin=svg.locator('[data-fallback-id]').first();
    await expect(pin).toBeVisible();
    const before=await svg.innerHTML();
    await page.locator('#zoom-in').click();
    expect(await svg.innerHTML()).not.toBe(before);
    await page.locator('#reset').click();
    await expect(page.locator('#hub')).toHaveValue('country');
    const province=svg.locator('path[role="button"]').first();
    await province.focus();
    await province.press('Enter');
    await expect(page.locator('#hub')).toHaveValue(/^province-/);
    await page.locator('#reset').click();
    await page.locator('#query').fill('no-such-location-test');
    await expect(page.locator('#empty')).toBeVisible();
    await expect(svg.locator('[data-fallback-id]')).toHaveCount(0);
    await expect(svg).toBeVisible();
  });
}
