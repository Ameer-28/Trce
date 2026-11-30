import { test, expect } from '@playwright/test';

test.describe('Landing Hero & Smart Auto-Hide Header (Adidas UX)', () => {
  test('Hero tidak menampilkan watermark TRCE latar dan navbar hilang saat scroll turun lalu muncul saat hover ke atas', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // 1. Watermark TRCE pada hero sudah dihilangkan (aria-hidden watermark tidak ada)
    const watermark = page.locator('section [aria-hidden="true"]', { hasText: /^TRCE$/ });
    await expect(watermark).toHaveCount(0);

    // 2. Di posisi paling atas (y=0), header terlihat penuh
    const header = page.locator('header');
    await expect(header).toHaveAttribute('data-header-visible', 'true');
    const initialBox = await header.boundingBox();
    expect(initialBox).not.toBeNull();
    expect((initialBox?.y ?? -1) >= 0).toBe(true);

    // 3. Scroll ke bawah -> header bersembunyi (-translate-y-full)
    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(450);

    await expect(header).toHaveAttribute('data-header-visible', 'false');
    await page.waitForTimeout(350);
    const hiddenBox = await header.boundingBox();
    expect(hiddenBox).not.toBeNull();
    expect((hiddenBox?.y ?? 0) + (hiddenBox?.height ?? 0)).toBeLessThanOrEqual(2);

    // 4. Pancing hover ke tepi atas layar -> header muncul kembali ke atas viewport
    await page.mouse.move(640, 10);
    await expect(header).toHaveAttribute('data-header-visible', 'true');
    await page.waitForTimeout(350);
    const hoverBox = await header.boundingBox();
    expect(hoverBox).not.toBeNull();
    expect(hoverBox?.y).toBeGreaterThanOrEqual(0);
    await expect(page.getByRole('link', { name: 'Jelajah', exact: true }).first()).toBeVisible();

    // 5. Geser kursor menjauh ke bawah area konten -> header sembunyi lagi
    await page.mouse.move(640, 450);
    await page.waitForTimeout(550);
    await expect(header).toHaveAttribute('data-header-visible', 'false');

    // 6. Scroll ke atas -> header kembali muncul
    await page.mouse.wheel(0, -300);
    await page.waitForTimeout(450);
    await expect(header).toHaveAttribute('data-header-visible', 'true');

    // 7. Pastikan tidak ada fitur keranjang belanja di navbar & pencarian paspor + kata kunci bekerja
    await expect(header.locator('[aria-label*="keranjang" i], [aria-label*="cart" i]')).toHaveCount(
      0,
    );
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      const searchInput = header.locator('#header-search-input');
      await expect(searchInput).toBeVisible();
      await searchInput.fill('TR-2K9M4P7V');
      await searchInput.press('Enter');
      await expect(page).toHaveURL(/\/g\/TR-2K9M4P7V$/, { timeout: 15000 });

      await searchInput.fill('rok');
      await searchInput.press('Enter');
      await expect(page).toHaveURL(/\/explore\?q=rok/, { timeout: 15000 });
      await expect(page.locator('[data-testid="listing-card"]')).toHaveCount(1);
      await expect(page.locator('[data-testid="listing-card"]').first()).toContainText(
        /Rok Motif Bunga/i,
      );
    } else {
      const searchToggle = header.getByRole('button', { name: /Buka kolom pencarian/i });
      await expect(searchToggle).toBeVisible();
      await searchToggle.click();
      const mobileInput = header.locator('#mobile-header-search-input');
      await expect(mobileInput).toBeVisible();
      await mobileInput.fill('denim');
      await mobileInput.press('Enter');
      await expect(page).toHaveURL(/\/explore\?q=denim/, { timeout: 15000 });
      await expect(page.locator('[data-testid="listing-card"]')).toHaveCount(1);
      await expect(page.locator('[data-testid="listing-card"]').first()).toContainText(
        /Celana Denim/i,
      );
    }
  });
});
