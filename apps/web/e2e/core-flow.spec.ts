import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import { E2E_FIXTURES } from './fixtures.js';

const SAMPLE_GARMENT_PHOTO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../public/garments/kaus-katun-hitam.jpg',
);

test.describe('Trce Core E2E Flows', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });
  test('Flow 1: Public Explorer, Drop-points Directory, and Anonymous Passport', async ({
    page,
  }) => {
    // 1. Visit Landing Page
    await page.goto('/');
    await expect(page).toHaveTitle(/Trce/i);
    await expect(page.locator('h1')).toContainText(/Kartu Pakaian Digital/i);

    // Verify key links on landing page (desktop & mobile)
    await expect(page.getByText(/Sirkularitas Tekstil/i).first()).toBeVisible();
    await expect(page.locator('a[href="/explore"]:visible').first()).toBeVisible();
    await expect(page.locator('a[href="/drop-points"]:visible').first()).toBeVisible();

    // 2. Navigate to Explore Page (desktop uses navbar search; mobile keeps in-page search)
    await page.goto('/explore');
    await expect(page.locator('h1')).toContainText(/Tukar & Donasi/i);
    const isDesktopViewport = (page.viewportSize()?.width ?? 1280) >= 1024;
    const searchInput = isDesktopViewport
      ? page.locator('#header-search-input')
      : page.locator('input[placeholder*="Cari"]');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Kemeja');
    await expect(searchInput).toHaveValue('Kemeja');
    await expect(page.getByTestId('explore-filter-trigger')).toBeVisible();

    // 3. Navigate to Drop Points Directory
    await page.goto('/drop-points');
    await expect(page).toHaveTitle('Trce');
    await expect(page.locator('h1')).toContainText(/Titik Kumpul/i);

    // Switch to Map view and ensure SelectMenu dropdown opens ABOVE the Leaflet map rather than behind tiles/controls
    await page.getByRole('button', { name: /Peta/i }).click();
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 15000 });
    const routeDropdown = page.locator('#filter-route');
    await routeDropdown.scrollIntoViewIfNeeded();
    await routeDropdown.click();
    const routeListbox = page.getByRole('listbox');
    await expect(routeListbox).toBeVisible();
    const isAboveMap = await page.evaluate(() => {
      const listbox = document.querySelector('[role="listbox"]');
      if (!listbox) return false;
      const rect = listbox.getBoundingClientRect();
      const hitCenter = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
      const hitBottom = document.elementFromPoint(
        rect.left + rect.width / 2,
        Math.min(rect.bottom - 4, window.innerHeight - 2),
      );
      return Boolean(
        hitCenter && listbox.contains(hitCenter) && hitBottom && listbox.contains(hitBottom),
      );
    });
    expect(isAboveMap).toBe(true);

    // Select a specific route option cleanly, then reset back to all routes before switching to list view
    await routeListbox.getByRole('option').nth(1).click();
    await expect(routeListbox).toBeHidden();
    await routeDropdown.click();
    await page.getByRole('listbox').getByRole('option').first().click();

    // Switch to list view for accessible verification
    const listViewBtn = page.getByRole('button', { name: /Daftar/i });
    if (await listViewBtn.isVisible()) {
      await listViewBtn.click();
    }
    await expect(page.getByText(/Bank Sampah/i).first()).toBeVisible();

    // 4. Visit Anonymous Public Passport
    await page.goto(`/g/${E2E_FIXTURES.publicGarmentCode}`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(
      page.getByText(/Paspor Pakaian/i).or(page.getByText(/Riwayat Sirkularitas/i)),
    ).toBeVisible();

    // Verify noindex meta tag for privacy
    const robotsMeta = page.locator('meta[name="robots"]');
    await expect(robotsMeta).toHaveAttribute('content', /noindex/);

    // Verify anonymity: zero email address or raw internal UUIDs
    const pageText = await page.innerText('body');
    expect(pageText).not.toMatch(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    expect(pageText).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  });

  test('Flow 2: Complete Circular Journey (Garment Creation -> QR -> Handover Token -> Collector Drop-Off)', async ({
    page,
    browser,
  }) => {
    // -------------------------------------------------------------
    // PHASE A: Consumer creates garment and generates handover token
    // -------------------------------------------------------------
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');

    // Wait for auth redirect
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/Lemari Pakaian/i);

    const isConsumerMobile = (page.viewportSize()?.width ?? 1280) < 768;

    // Desktop: "Buat Kartu Pakaian" button (opens modal form); Mobile: "+" center button on bottom nav (/wardrobe/new)
    if (isConsumerMobile) {
      await page
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/new"]')
        .click();
      await expect(page).toHaveURL(/\/wardrobe\/new$/, { timeout: 15000 });
    } else {
      await page.click('button:has-text("Buat Kartu Pakaian")');
    }
    await expect(page.getByText(/Langkah 1 dari 3/i)).toBeVisible();

    // Step 1: Info Dasar & Wajib Foto Pakaian
    const testGarmentName = `Kaus Uji Sirkular ${Date.now().toString().slice(-4)}`;
    await page.fill('input#name', testGarmentName);
    await page.locator('#category').click();
    await page.locator('[role="listbox"] [role="option"][data-value="top"]').click();
    await page.fill('input#size', 'L');
    await page.fill('input#color', 'Putih');
    await page.locator('#condition').click();
    await page.locator('[role="listbox"] [role="option"][data-value="not_wearable"]').click();

    // Validasi wajib foto: tidak bisa lanjut sebelum foto dipilih
    await page.click('button:has-text("Lanjutkan")');
    await expect(page.getByText(/Foto pakaian wajib diunggah\./i)).toBeVisible();

    await page.setInputFiles('input[data-testid="garment-photo-input"]', SAMPLE_GARMENT_PHOTO);
    await page.click('button:has-text("Lanjutkan")');

    // Step 2: Komposisi Serat
    await expect(page.getByText(/Asal Sumber Data Komposisi/i)).toBeVisible();
    await expect(page.getByText(/Total tepat 100%/i)).toBeVisible();
    await page.click('button:has-text("Lanjutkan")');

    // Step 3: Analisis Otomatis Mesin Domain Trce
    await expect(page.getByText(/Analisis Otomatis Mesin Domain Trce/i)).toBeVisible();
    await expect(page.getByText(/Selulosa Murni/i).first()).toBeVisible();
    await expect(page.getByText(/Daur Ulang Serat Selulosa/i).first()).toBeVisible();

    // Submit garment creation
    const createRoot = isConsumerMobile
      ? page.locator('main#main-content')
      : page.locator('div[role="dialog"]');
    await createRoot.locator('button[type="submit"]').click();
    if (isConsumerMobile) {
      await expect(page).toHaveURL(/\/wardrobe$/, { timeout: 15000 });
    } else {
      await expect(createRoot).not.toBeVisible({ timeout: 15000 });
    }

    // Find created garment card in wardrobe list with uploaded photo visible
    const card = page
      .getByTestId('garment-card')
      .filter({ has: page.locator(`h3:has-text("${testGarmentName}")`) })
      .first();
    await expect(card).toBeVisible({ timeout: 15000 });
    const cardImg = card.locator('img').first();
    await expect(cardImg).toBeVisible({ timeout: 10000 });
    await expect
      .poll(
        async () =>
          cardImg.evaluate(
            (img: HTMLImageElement) =>
              img.complete && img.naturalWidth > 0 && img.currentSrc.includes('supabase.co'),
          ),
        { timeout: 15000 },
      )
      .toBe(true);

    // Read generated public code directly from the card
    const publicCodeEl = card.locator('span.font-mono').first();
    const createdGarmentCode = (await publicCodeEl.innerText()).trim();
    expect(createdGarmentCode).toMatch(/^TR-[0-9A-Z]{8}$/);

    // Open Hangtag QR Modal directly from card button
    await card.getByRole('button', { name: 'QR' }).click();
    const qrModal = page.locator('div[role="dialog"]');
    await expect(qrModal).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/Kartu QR Paspor Pakaian/i)).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible();

    // Close QR modal
    await page.keyboard.press('Escape');
    await expect(qrModal).not.toBeVisible({ timeout: 5000 });

    // Navigate to End-of-Life route selection via card "Rute" link
    const ruteLink = card.locator('a[href*="/end-of-life"]').first();
    await ruteLink.click();
    await expect(page).toHaveURL(/\/end-of-life/, { timeout: 15000 });

    // On End-of-Life page, switch to list view
    await expect(page.getByText(/Rute Akhir Masa Pakai/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Daftar/i }).click();

    // Select the first eligible drop point
    const dropPointBtn = page.locator('button:has-text("Pilih Titik Ini")').first();
    await expect(dropPointBtn).toBeVisible({ timeout: 10000 });
    await dropPointBtn.click();

    // Generate Handover Intent Code
    const createTokenBtn = page.getByRole('button', { name: /Buat Kode Serah-Terima/i });
    await expect(createTokenBtn).toBeVisible();
    await createTokenBtn.click();

    // Capture the 6-Digit Handover Token from Modal
    await expect(page.getByText(/Kode Serah-Terima Pakaian/i)).toBeVisible();
    await expect(page.getByText(/Kode ini hanya ditampilkan sekali!/i)).toBeVisible();

    const tokenDisplay = page.locator('div.text-4xl, div.text-5xl').first();
    await expect(tokenDisplay).toBeVisible({ timeout: 10000 });
    const handoverToken = (await tokenDisplay.innerText()).trim().replace(/\s+/g, '');
    expect(handoverToken).toMatch(/^\d{6}$/);

    // Close token modal
    await page.getByRole('button', { name: /Tutup/i }).click();

    // -------------------------------------------------------------
    // PHASE B: Collector processes drop-off in fresh isolated browser context
    // -------------------------------------------------------------
    const collectorContext = await browser.newContext();
    const collectorPage = await collectorContext.newPage();

    try {
      await collectorPage.goto('/login');
      await collectorPage.fill('input#email', E2E_FIXTURES.collectorEmail);
      await collectorPage.fill('input#password', E2E_FIXTURES.demoPassword);
      await collectorPage.click('button[type="submit"]');

      await expect(collectorPage).toHaveURL(/\/wardrobe|\/collector/, { timeout: 15000 });

      // Navigate to collector dashboard
      await collectorPage.goto('/collector');
      await expect(collectorPage).toHaveURL(/\/collector/, { timeout: 15000 });
      await expect(collectorPage.locator('h1')).toContainText(/Petugas Titik Kumpul/i);

      // Screen 1: Drop-off Authentication
      await expect(collectorPage.getByText(/Layar 1: Identifikasi/i)).toBeVisible();
      await expect(collectorPage.locator('#select-point')).toBeVisible({ timeout: 10000 });
      await expect(collectorPage.locator('#select-point')).not.toContainText('Pilih opsi...', {
        timeout: 10000,
      });

      await collectorPage.fill('input#input-public-code', createdGarmentCode);
      await collectorPage.fill('input#input-token', handoverToken);
      await collectorPage.click('button:has-text("Periksa Kode Pakaian")');

      // Screen 2: Physical Verification
      await expect(collectorPage.getByText(/Hasil Pemeriksaan Fisik Label/i)).toBeVisible({
        timeout: 15000,
      });
      await collectorPage.click('button:has-text("Lanjut ke Alokasi Batch")');

      // Screen 3: Batch Allocation Confirmation
      await expect(collectorPage.getByText(/Layar 3: Konfirmasi Alokasi Batch/i)).toBeVisible({
        timeout: 15000,
      });
      const submitBtn = collectorPage.locator(
        'button:has-text("Konfirmasi Penerimaan & Masukkan Batch")',
      );
      await submitBtn.scrollIntoViewIfNeeded();
      await submitBtn.click();

      // Screen 4: Success Result
      await expect(collectorPage.getByText(/Pakaian Berhasil Diterima!/i)).toBeVisible({
        timeout: 15000,
      });
    } finally {
      await collectorContext.close();
    }
  });

  test('Flow 3: Collector Batch Manifest and CSV Export Verification', async ({ page }) => {
    // 1. Login as collector
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.collectorEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');

    // Wait for auth redirect
    await expect(page).toHaveURL(/\/wardrobe|\/collector/, { timeout: 15000 });

    // 2. Navigate to collector dashboard (sidebar on desktop, mobile menu on small screens)
    await page.goto('/collector');
    await expect(page).toHaveURL(/\/collector/, { timeout: 15000 });
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;

    // 3. Navigate to dedicated Batches page via sidebar/menu
    if (isMobile) {
      await page.getByRole('button', { name: 'Buka menu navigasi' }).click();
      await page.locator('a[href="/collector/batches"]:visible').first().click();
    } else {
      await page
        .locator('nav[aria-label="Navigasi mode petugas"] a[href="/collector/batches"]')
        .click();
    }
    await expect(page).toHaveURL(/\/collector\/batches$/, { timeout: 15000 });
    await expect(page.getByText(/Kelola Batch & Manifest Daur Ulang/i)).toBeVisible({
      timeout: 10000,
    });

    // 4. Click "Lihat Manifest" on first batch
    const manifestLink = page.locator('a[href*="/collector/batches/"]').first();
    await expect(manifestLink).toBeVisible({ timeout: 10000 });
    await manifestLink.click();

    // 5. Verify Manifest detail page
    await expect(page).toHaveURL(/\/collector\/batches\//, { timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/MANIFEST/i);
    await expect(page.getByRole('button', { name: /Unduh CSV/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Cetak/i })).toBeVisible();

    // 6. Check item table contains columns
    await expect(page.getByText(/Kode Publik/i).first()).toBeVisible();
    await expect(page.getByText(/Komposisi/i).first()).toBeVisible();
    await expect(page.getByText(/Verifikasi/i).first()).toBeVisible();
  });
});
