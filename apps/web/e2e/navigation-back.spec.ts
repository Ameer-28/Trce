import { test, expect } from '@playwright/test';
import { E2E_FIXTURES } from './fixtures';

test.describe('Navigation BackLink Universal Deterministic Href (T4 · B3 · D15)', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });
  test('Rute Publik: /explore, /drop-points, /brands, dan /g/[code] memiliki BackLink menuju Beranda (/)', async ({
    page,
  }) => {
    const publicRoutes = [
      { path: '/explore', expectedParent: '/', expectedLabel: /Beranda/i },
      { path: '/drop-points', expectedParent: '/', expectedLabel: /Beranda/i },
      { path: '/brands', expectedParent: '/', expectedLabel: /Beranda/i },
      {
        path: `/g/${E2E_FIXTURES.publicGarmentCode}`,
        expectedParent: '/',
        expectedLabel: /Beranda/i,
      },
    ];

    for (const route of publicRoutes) {
      await page.goto(route.path);
      const backLink = page.locator('[data-testid="back-link"]').first();
      await expect(backLink).toBeVisible();
      await expect(backLink).toHaveAttribute('href', route.expectedParent);
      await expect(backLink).toContainText(route.expectedLabel);

      // Verifikasi klik membawa kembali ke induk logis
      await backLink.click();
      await expect(page).toHaveURL(new RegExp(`${route.expectedParent.replace('/', '\\/')}$`));
    }
  });

  test('Rute Konsumen: /wardrobe/new dan /wardrobe/requests memiliki BackLink menuju /wardrobe', async ({
    page,
  }) => {
    // 1. Login sebagai Consumer
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });

    const consumerRoutes = [
      { path: '/wardrobe/new', expectedParent: '/wardrobe' },
      { path: '/wardrobe/listings', expectedParent: '/wardrobe' },
      { path: '/wardrobe/requests', expectedParent: '/wardrobe' },
    ];

    for (const route of consumerRoutes) {
      await page.goto(route.path);
      const backLink = page.locator('[data-testid="back-link"]').first();
      await expect(backLink).toBeVisible();
      await expect(backLink).toHaveAttribute('href', route.expectedParent);

      await backLink.click();
      await expect(page).toHaveURL(/\/wardrobe$/);
    }
  });

  test('Rute Kolektor: Detail Batch memiliki BackLink deterministik menuju /collector tanpa membuat data', async ({
    page,
  }) => {
    // 1. Login sebagai Collector
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.collectorEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/collector/, { timeout: 15000 });

    // 2. Ambil batch yang sudah ada dari halaman daftar batch (zero DB residue)
    await page.goto('/collector/batches');
    const firstBatchLink = page.locator('a[href^="/collector/batches/"]').first();
    const batchCount = await firstBatchLink.count();

    if (batchCount > 0) {
      const batchHref = await firstBatchLink.getAttribute('href');
      if (batchHref) {
        await page.goto(batchHref);
        const backLink = page.locator('[data-testid="back-link"]').first();
        await expect(backLink).toBeVisible();
        await expect(backLink).toHaveAttribute('href', '/collector');

        await backLink.click();
        await expect(page).toHaveURL(/\/collector$/);
      }
    }
  });
});
