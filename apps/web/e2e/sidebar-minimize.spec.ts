import { test, expect } from '@playwright/test';
import { E2E_FIXTURES } from './fixtures';

test.describe('Desktop Sidebar Minimize / Expand Feature', () => {
  test('Consumer sidebar can be minimized to icon rail, persists across reload/navigation, and restores cleanly', async ({
    page,
  }) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;

    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });

    if (isMobile) {
      // Pada viewport mobile, sidebar desktop & top bar mobile tersembunyi, digantikan bottom navbar konsumen
      await expect(page.getByTestId('sidebar-collapse-toggle')).toBeHidden();
      await expect(page.locator('header.trce-glass-header')).toHaveCount(0);
      await expect(page.locator('nav[aria-label="Navigasi bawah konsumen"]')).toBeVisible();
      return;
    }

    const sidebar = page.locator('aside[data-collapsed]');
    const toggleBtn = page.getByTestId('sidebar-collapse-toggle');

    await expect(page.locator('header.trce-glass-header')).toBeHidden();
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toHaveAttribute('data-collapsed', 'false');
    await expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(toggleBtn).toHaveAttribute('aria-label', 'Kecilkan sidebar');
    await expect(page.getByText('Lemari Sirkular', { exact: true })).toBeVisible();

    const expandedBox = await sidebar.boundingBox();
    const viewportHeight = page.viewportSize()?.height ?? 720;
    expect(expandedBox?.width).toBeGreaterThanOrEqual(240);
    expect(expandedBox?.height).toBeGreaterThanOrEqual(viewportHeight - 40);

    // Pastikan fitur "Cari halaman" tidak ditampilkan pada sidebar konsumen
    await expect(page.locator('.gn-sidebar-search')).toHaveCount(0);

    // Uji berpindah ke seluruh menu di sidebar berurutan tanpa keluar sendiri dari akun
    const consumerRoutes = [
      { href: '/wardrobe/listings', urlPattern: /\/wardrobe\/listings$/ },
      { href: '/wardrobe/requests', urlPattern: /\/wardrobe\/requests$/ },
      { href: '/wardrobe/explore', urlPattern: /\/wardrobe\/explore$/ },
      { href: '/wardrobe/drop-points', urlPattern: /\/wardrobe\/drop-points$/ },
      { href: '/wardrobe', urlPattern: /\/wardrobe$/ },
    ];
    for (const route of consumerRoutes) {
      await page
        .locator(`nav[aria-label="Navigasi utama konsumen"] a[href="${route.href}"]`)
        .click();
      await expect(page).toHaveURL(route.urlPattern, { timeout: 15000 });
      await expect(page.locator('#account-menu-button')).toBeVisible();
      await expect(page.getByText('Autentikasi Diperlukan')).toHaveCount(0);
    }

    // Klik untuk minimize sidebar (GSAP Flip -> ~68px icon rail)
    await toggleBtn.click();
    await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    await expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(toggleBtn).toHaveAttribute('aria-label', 'Perluas sidebar');
    await expect(page.getByText('Lemari Sirkular', { exact: true })).toHaveCount(0);

    // Tunggu transisi CSS selesai dan verifikasi lebar mengecil menjadi icon rail (~80px)
    await expect
      .poll(async () => Math.round((await sidebar.boundingBox())?.width ?? 999))
      .toBeLessThanOrEqual(96);

    // Verifikasi semua tautan navigasi tetap memiliki aria-label & dapat diklik
    const exploreLink = page.locator(
      'nav[aria-label="Navigasi utama konsumen"] a[href="/wardrobe/explore"]',
    );
    await expect(exploreLink).toHaveAttribute('aria-label', 'Jelajah');
    await exploreLink.click();
    await expect(page).toHaveURL(/\/wardrobe\/explore$/, { timeout: 15000 });

    // Status minimize tetap bertahan setelah navigasi dan reload halaman
    await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    await expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    // Klik lagi untuk memperluas kembali
    await toggleBtn.click();
    await expect(sidebar).toHaveAttribute('data-collapsed', 'false');
    await expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Lemari Sirkular', { exact: true })).toBeVisible();
  });

  test('Collector sidebar hides page search and maintains session across menu switches', async ({
    page,
  }) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
    if (isMobile) return;

    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.collectorEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/collector/, { timeout: 15000 });

    await expect(page.locator('.gn-sidebar-search')).toHaveCount(0);

    const collectorRoutes = [
      { href: '/collector/batches', urlPattern: /\/collector\/batches$/ },
      { href: '/collector/recycler', urlPattern: /\/collector\/recycler$/ },
      { href: '/collector/drop-points', urlPattern: /\/collector\/drop-points$/ },
      { href: '/collector', urlPattern: /\/collector$/ },
    ];
    for (const route of collectorRoutes) {
      await page.locator(`nav[aria-label="Navigasi mode petugas"] a[href="${route.href}"]`).click();
      await expect(page).toHaveURL(route.urlPattern, { timeout: 15000 });
      await expect(page.locator('#account-menu-button')).toBeVisible();
      await expect(page.getByText('Autentikasi Diperlukan')).toHaveCount(0);
    }
  });
});
