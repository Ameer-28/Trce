import { test, expect } from '@playwright/test';

test.describe('Landing Live Catalog & Unified Auth Layout', () => {
  test('/login uses split layout with Liquid Glass panel and Login/Register spring switch kept on the right', async ({
    page,
  }) => {
    const isDesktop = (page.viewportSize()?.width ?? 1280) >= 768;

    await page.goto('/login');
    await expect(page).toHaveTitle('Trce');
    await expect(page.getByRole('heading', { name: /Selamat datang kembali/i })).toBeVisible();
    await expect(page.getByText(/Pakaian Berharga Hingga Akhir/i)).toHaveCount(0);
    await expect(page.locator('[data-testid="back-link"]')).toBeVisible();

    const loginSwitch = page.getByRole('radio', { name: 'Masuk' });
    const registerSwitch = page.getByRole('radio', { name: 'Daftar' });
    await expect(loginSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(registerSwitch).toHaveAttribute('aria-checked', 'false');

    const loginBrandBox = await page.getByTestId('login-brand-panel').boundingBox();
    const loginFormBox = await page.locator('main#main-content').boundingBox();
    expect(loginBrandBox).not.toBeNull();
    expect(loginFormBox).not.toBeNull();
    if (isDesktop) {
      expect(loginFormBox!.x).toBeGreaterThan(loginBrandBox!.x);
    } else {
      expect(loginBrandBox!.y).toBeLessThan(loginFormBox!.y);
    }

    await registerSwitch.click();
    await expect(page).toHaveURL(/\/register$/, { timeout: 10000 });
    await expect(registerSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('heading', { name: /Buat Akun Trce/i })).toBeVisible();
    await expect(page.getByTestId('login-brand-panel')).toBeVisible();
    await expect(page.locator('input#displayName')).toBeVisible();
    await expect(page.locator('input#email')).toHaveAttribute('inputmode', 'email');
    await expect(page.getByRole('button', { name: 'Tampilkan kata sandi' })).toBeVisible();
    await expect(page.locator('[data-testid="back-link"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Daftar dengan Google/i })).toBeVisible();

    const registerBrandBox = await page.getByTestId('login-brand-panel').boundingBox();
    const registerFormBox = await page.locator('main#main-content').boundingBox();
    expect(registerBrandBox).not.toBeNull();
    expect(registerFormBox).not.toBeNull();
    if (isDesktop) {
      expect(registerFormBox!.x).toBeGreaterThan(registerBrandBox!.x);
    } else {
      expect(registerBrandBox!.y).toBeLessThan(registerFormBox!.y);
    }

    await loginSwitch.click();
    await expect(page).toHaveURL(/\/login$/, { timeout: 10000 });
    await expect(loginSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('heading', { name: /Selamat datang kembali/i })).toBeVisible();
  });

  test('Landing Katalog Sirkular Trce renders live registered garments instead of dummy cards', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Trce');
    await expect(page.getByText(/\bB2B\b/)).toHaveCount(0);

    const catalogGrid = page.getByTestId('landing-catalog-grid');
    await expect(catalogGrid).toBeVisible({ timeout: 15000 });

    const cards = catalogGrid.getByTestId('landing-catalog-card');
    await expect(cards).toHaveCount(8);
    await expect(catalogGrid).not.toContainText('Kemeja Oxford Workwear');
    await expect(catalogGrid).not.toContainText('Siap Batching');

    // Navigating to a rendered passport card opens the real registered passport page
    const firstPassportLink = cards.first().locator('a[href^="/g/"]').first();
    const href = await firstPassportLink.getAttribute('href');
    expect(href).toMatch(/^\/g\/TR-[0-9A-Z]{8}$/);
    await firstPassportLink.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator('h1')).toBeVisible();
  });
});
