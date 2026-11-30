import { test, expect } from '@playwright/test';

test.describe('Dynamic Back History, Breadcrumbs & 100% Desktop Scale', () => {
  test('Kembali dari paspor kembali ke tampilan Jelajah beserta filter aktif dan menampilkan breadcrumb Adidas-style', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1536, height: 864 });

    // 1. Mulai dari Beranda lalu masuk ke Jelajah
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('header nav a[href="/explore"]').click();
    await expect(page).toHaveURL(/\/explore$/);

    const exploreBreadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(exploreBreadcrumb).toContainText('Beranda');
    await expect(exploreBreadcrumb).toContainText(/Tukar & Donasi/i);
    await expect(page.locator('h1')).toHaveText(/Tukar & Donasi/i);
    await expect(page.getByText(/^\d+\s+Pakaian$/i)).toHaveCount(0);

    // 2. Terapkan filter Kategori via Filter Drawer kanan
    await page.getByTestId('explore-filter-trigger').click();
    const drawer = page.getByRole('dialog', { name: /Filter dan urutkan pakaian/i });
    await expect(drawer).toBeVisible();
    await drawer.getByRole('checkbox', { name: /Bawahan/i }).click();
    await drawer.getByRole('button', { name: /Terapkan/i }).click();
    await expect(page).toHaveURL(/\/explore\?category=bottom/);

    // Breadcrumb harus otomatis menunjukkan kategori aktif: Beranda / Tukar & Donasi / Bawahan
    await expect(exploreBreadcrumb).toContainText('Beranda');
    await expect(exploreBreadcrumb).toContainText(/Tukar & Donasi/i);
    await expect(exploreBreadcrumb).toContainText(/Bawahan/i);

    // Hasil chip filter aktif di desktop harus sejajar satu baris dengan tombol Filter & Urutkan
    const alignment = await page.evaluate(() => {
      const chips = document.querySelector('[data-testid="explore-active-chips"] button');
      const trigger = document.querySelector('[data-testid="explore-filter-trigger"]');
      if (!chips || !trigger) return null;
      const chipRect = chips.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();
      return {
        chipMidY: chipRect.top + chipRect.height / 2,
        triggerMidY: triggerRect.top + triggerRect.height / 2,
        chipRight: chipRect.right,
        triggerLeft: triggerRect.left,
      };
    });
    expect(alignment).not.toBeNull();
    expect(Math.abs(alignment!.chipMidY - alignment!.triggerMidY)).toBeLessThanOrEqual(8);
    expect(alignment!.chipRight).toBeLessThan(alignment!.triggerLeft);

    // 3. Klik kartu pakaian pertama untuk masuk ke Paspor Digital
    const firstPassportLink = page.locator('[data-testid="listing-card"] a[href^="/g/"]').first();
    const targetHref = await firstPassportLink.getAttribute('href');
    expect(targetHref).toBeTruthy();
    await firstPassportLink.click();
    await expect(page).toHaveURL(new RegExp(`${targetHref}$`));

    // Breadcrumb paspor menampilkan konteks Tukar & Donasi + Kategori + Kode TR-...
    const passportBreadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(passportBreadcrumb).toContainText('Beranda');
    await expect(passportBreadcrumb).toContainText(/Tukar & Donasi/i);
    await expect(passportBreadcrumb).toContainText(/Bawahan/i);

    // 4. Klik "Kembali" -> WAJIB kembali ke /explore?category=bottom (BUKAN ke Beranda /)
    const backLink = page.getByTestId('back-link');
    await expect(backLink).toHaveAttribute('href', '/explore?category=bottom');
    await backLink.click();
    await expect(page).toHaveURL(/\/explore\?category=bottom/);

    // 5. Setelah kembali ke /explore?category=bottom, klik "Kembali" lagi -> kembali ke Beranda / (tanpa loop balik ke paspor)
    await expect(page.getByTestId('back-link')).toHaveAttribute('href', '/');
    await page.getByTestId('back-link').click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('Kembali ke tampilan sebelumnya berlaku juga untuk menu lain (/explore -> /drop-points dan /g/[code] -> /drop-points)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1536, height: 864 });

    await page.goto('/explore', { waitUntil: 'networkidle' });
    await page.locator('header nav a[href="/drop-points"]').click();
    await expect(page).toHaveURL(/\/drop-points$/);

    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(breadcrumb).toContainText('Beranda');
    await expect(breadcrumb).toContainText(/Titik Kumpul/i);

    // Kembali harus mengarah ke /explore (tampilan sebelum masuk Titik Kumpul)
    await expect(page.getByTestId('back-link')).toHaveAttribute('href', '/explore');
    await page.getByTestId('back-link').click();
    await expect(page).toHaveURL(/\/explore$/, { timeout: 15000 });

    // Dari katalog -> buka paspor -> lalu berpindah ke menu Titik Kumpul -> Kembali kembali ke paspor
    const passportLink = page.locator('[data-testid="listing-card"] a[href^="/g/"]').first();
    const passportHref = await passportLink.getAttribute('href');
    expect(passportHref).toBeTruthy();
    await passportLink.click();
    await expect(page).toHaveURL(new RegExp(`${passportHref}$`), { timeout: 15000 });

    await page.locator('header nav a[href="/drop-points"]').click();
    await expect(page).toHaveURL(/\/drop-points$/, { timeout: 15000 });
    await expect(page.getByTestId('back-link')).toHaveAttribute('href', passportHref!);
  });

  test('Kontainer desktop 100% (1536px) memanfaatkan lebar secara proporsional tanpa overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1536, height: 864 });
    await page.goto('/explore', { waitUntil: 'networkidle' });

    const metrics = await page.evaluate(() => {
      const main = document.querySelector('main');
      const mainHeader = document.querySelector('main header');
      const h1 = document.querySelector('h1');
      const headerRow = document.querySelector('header > div');
      const rectMain = main?.getBoundingClientRect();
      const rectHeader = headerRow?.getBoundingClientRect();
      const h1Style = h1 ? getComputedStyle(h1) : null;
      const mainHeaderStyle = mainHeader ? getComputedStyle(mainHeader) : null;
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        mainWidth: rectMain?.width ?? 0,
        headerWidth: rectHeader?.width ?? 0,
        mainHeaderBorderBottom: mainHeaderStyle?.borderBottomWidth ?? '',
        h1FontSize: h1Style ? Number.parseFloat(h1Style.fontSize) : 0,
        h1FontWeight: h1Style?.fontWeight ?? '',
        h1FontStyle: h1Style?.fontStyle ?? '',
        h1FontFamily: h1Style?.fontFamily ?? '',
        rootFontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
      };
    });

    expect(metrics.rootFontSize).toBeGreaterThanOrEqual(17);
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
    expect(metrics.mainWidth).toBeGreaterThanOrEqual(1360);
    expect(metrics.headerWidth).toBeGreaterThanOrEqual(1360);
    expect(metrics.mainHeaderBorderBottom).toBe('0px');
    expect(metrics.h1FontSize).toBeGreaterThanOrEqual(40);
    expect(metrics.h1FontWeight).toBe('900');
    expect(metrics.h1FontStyle).toBe('normal');
    expect(metrics.h1FontFamily.toLowerCase()).toContain('montserrat');

    // Klik tombol Filter & Urutkan lalu tutup -> pastikan tidak meninggalkan ring/outline hijau setelah ditekan
    const filterBtn = page.getByTestId('explore-filter-trigger');
    await filterBtn.click();
    const drawer = page.getByRole('dialog', { name: /Filter dan urutkan pakaian/i });
    await expect(drawer).toBeVisible();
    await drawer.getByRole('button', { name: /Tutup panel filter/i }).click();
    await expect(drawer).toBeHidden();

    const triggerRing = await filterBtn.evaluate((el) => {
      const s = getComputedStyle(el);
      return { outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, boxShadow: s.boxShadow };
    });
    expect(triggerRing.outlineStyle === 'none' || triggerRing.outlineWidth === '0px').toBe(true);
    expect(triggerRing.boxShadow).not.toContain('13, 148, 136');
  });
});
