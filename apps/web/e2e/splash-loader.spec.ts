import { test, expect } from '@playwright/test';

test.describe('Pre-Entry Trce Logo Motion Loading Screen', () => {
  test('Displays logo-only splash once on initial entry, zooms out, and skips on SPA navigation and browser refresh', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const splash = page.getByTestId('site-splash-loader');
    await expect(splash).toBeVisible();
    await expect(splash.locator('img[alt="Logo Trce"]')).toBeVisible();
    await expect(splash.getByText('Identitas Tekstil Sirkular')).toHaveCount(0);
    await expect(splash.locator('svg')).toHaveCount(0);

    // Wait for logo zoom-to-cover expand & reveal transition to unmount cleanly
    await expect(splash).toHaveCount(0, { timeout: 5000 });
    await expect(page.locator('h1')).toBeVisible();

    const seenAfterFirstVisit = await page.evaluate(() =>
      window.sessionStorage.getItem('trce-splash-seen'),
    );
    expect(seenAfterFirstVisit).toBe('1');

    // Browser refresh on home page must keep splash hidden at frame 0 and unmounted after hydration
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('site-splash-loader')).toBeHidden();
    await expect(page.getByTestId('site-splash-loader')).toHaveCount(0);
    await expect(page.locator('h1')).toBeVisible();

    // Navigating via SPA Link also skips the loading screen
    await page.locator('a[href="/explore"]:visible').first().click();
    await expect(page).toHaveURL(/\/explore$/);
    await expect(page.getByTestId('site-splash-loader')).toHaveCount(0);

    // Refreshing on another route must also keep splash suppressed
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('site-splash-loader')).toBeHidden();
    await expect(page.getByTestId('site-splash-loader')).toHaveCount(0);
  });
});
