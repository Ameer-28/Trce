import { test, expect } from '@playwright/test';
import { E2E_FIXTURES } from './fixtures';

test.describe('UI Fixes & Catalog Expansion Regression', () => {
  test('Mobile /explore aligns compact active filter chips on the same row as Filter & Urutkan', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/explore?type=swap');
    await expect(page).toHaveTitle('Trce');

    const chipsContainer = page.getByTestId('explore-active-chips');
    const filterTrigger = page.getByTestId('explore-filter-trigger');
    await expect(chipsContainer.locator('button').first()).toBeVisible({ timeout: 15000 });
    await expect(filterTrigger).toBeVisible();

    const layout = await page.evaluate(() => {
      const chip = document.querySelector('[data-testid="explore-active-chips"] button');
      const trigger = document.querySelector('[data-testid="explore-filter-trigger"]');
      if (!chip || !trigger) return null;
      const chipRect = chip.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();
      return {
        chipMidY: chipRect.top + chipRect.height / 2,
        triggerMidY: triggerRect.top + triggerRect.height / 2,
        chipHeight: chipRect.height,
        chipRight: chipRect.right,
        triggerLeft: triggerRect.left,
      };
    });

    expect(layout).not.toBeNull();
    expect(Math.abs(layout!.chipMidY - layout!.triggerMidY)).toBeLessThanOrEqual(8);
    expect(layout!.chipRight).toBeLessThan(layout!.triggerLeft);
    expect(layout!.chipHeight).toBeLessThanOrEqual(34);
  });

  test('/brands displays Mitra Merek branding with Trce browser title and expanded /explore catalog', async ({
    page,
  }) => {
    await page.goto('/brands');
    await expect(page).toHaveTitle('Trce');
    await expect(page.getByText('Portal Mitra Merek Sirkular')).toBeVisible();
    await expect(page.getByText(/\bB2B\b/)).toHaveCount(0);

    // Verify page surface background (#f8f7f9) and ink palette tokens are active on rendered DOM
    const paletteStyles = await page.evaluate(() => {
      const bodyStyle = window.getComputedStyle(document.body);
      return {
        bodyBg: bodyStyle.backgroundColor,
        bodyColor: bodyStyle.color,
      };
    });
    expect(paletteStyles.bodyBg).toBe('rgb(248, 247, 249)');
    expect(paletteStyles.bodyColor).toBe('rgb(6, 23, 22)');

    await page.goto('/explore');
    await expect(page).toHaveTitle('Trce');
    const cards = page.locator('[data-testid="listing-card"]');
    await expect(cards.first()).toBeVisible({ timeout: 15000 });
    expect(await cards.count()).toBeGreaterThanOrEqual(15);
  });

  test('Landing hero renders animated circular garment lifecycle diagram with all loaded sprites', async ({
    page,
  }) => {
    await page.goto('/');
    const diagram = page.getByRole('region', {
      name: 'Diagram alur hidup pakaian sirkular Trce',
    });
    await expect(diagram).toBeVisible({ timeout: 15000 });

    // Pastikan seluruh gambar tahapan dan panah dimuat utuh tanpa broken image serta beresolusi hasil upscale (>= 900px)
    const brokenImages = await diagram.evaluate((el) => {
      const imgs = Array.from(el.querySelectorAll('img'));
      const stepWidths = imgs
        .filter((img) => img.getAttribute('src')?.includes('flow-step-'))
        .map((img) => img.naturalWidth);
      return {
        total: imgs.length,
        broken: imgs.filter((img) => !img.complete || img.naturalWidth === 0).length,
        minStepWidth: stepWidths.length > 0 ? Math.min(...stepWidths) : 0,
      };
    });
    expect(brokenImages.total).toBe(8);
    expect(brokenImages.broken).toBe(0);
    expect(brokenImages.minStepWidth).toBeGreaterThanOrEqual(900);

    // Pastikan tidak ada kotak pembungkus, garis putus-putus, tombol jeda/putar, maupun penjelasan
    const diagramChecks = await diagram.evaluate((el) => ({
      hasCardFrame: el.classList.contains('trce-glass') || el.closest('.trce-glass') !== null,
      dashedOrbitCount: el.querySelectorAll('ellipse, .trce-flow-orbit').length,
    }));
    expect(diagramChecks.hasCardFrame).toBe(false);
    expect(diagramChecks.dashedOrbitCount).toBe(0);
    await expect(page.getByText('FASHION SIRKULAR INDONESIA')).toHaveCount(0);
    await expect(page.getByText('PAKAIAN BERHARGA HINGGA AKHIR.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Jeda' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Putar' })).toHaveCount(0);
    await expect(page.getByTestId('lifecycle-active-caption')).toHaveCount(0);

    // Klik langsung adegan Tahap 4 tetap memfokuskan tahap tersebut
    const step4Button = page.getByRole('button', {
      name: /Dikelompokkan Menjadi Batch untuk Daur Ulang/i,
    });
    await step4Button.click();
    await expect(step4Button).toHaveAttribute('aria-pressed', 'true');
  });

  test('/drop-points shows selected drop-point summary bar with deposit CTA and OpenStreetMap directions link', async ({
    page,
  }) => {
    await page.goto('/drop-points');

    const pickButton = page.getByRole('button', { name: /^Pilih /i }).first();
    await expect(pickButton).toBeVisible({ timeout: 15000 });
    await pickButton.click();

    const summaryBar = page.getByTestId('selected-drop-point-bar');
    await expect(summaryBar).toBeVisible();
    await expect(summaryBar).toContainText(/Titik Kumpul Terpilih/i);

    const depositLink = summaryBar.getByRole('link', { name: /Setor Pakaian ke Titik Ini/i });
    await expect(depositLink).toHaveAttribute('href', '/login?next=%2Fwardrobe');

    const osmLink = summaryBar.getByRole('link', { name: /Buka Arah Peta/i });
    await expect(osmLink).toHaveAttribute('href', /^https:\/\/www\.openstreetmap\.org\//);

    await summaryBar.getByRole('button', { name: /Tutup/i }).click();
    await expect(summaryBar).toHaveCount(0);
  });

  test('/wardrobe/g/TR-18HE4W6Z shows Ajukan Permintaan and Consumer End-of-Life lists Bank Sampah Induk Berkah Hijau', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });

    await page.goto('/wardrobe/g/TR-18HE4W6Z');
    const main = page.locator('main#main-content');
    await expect(main.getByTestId('passport-listing-note')).toContainText(
      /Catatan \/ Keinginan Pertukaran/i,
    );
    await expect(main.getByTestId('passport-listing-note')).toContainText(/Donasi gamis satin/i);
    await expect(main.getByRole('button', { name: 'Ajukan Permintaan' })).toBeVisible();
    await expect(main.getByRole('button', { name: 'Salin Tautan' })).toBeVisible();
    await expect(main.getByText(/Lihat di Bursa Tukar & Donasi/i)).toHaveCount(0);
    await expect(main.getByRole('link', { name: /^Titik Kumpul$/i })).toHaveCount(0);

    await main.getByRole('button', { name: 'Ajukan Permintaan' }).click();
    const requestDialog = page.getByRole('dialog');
    await expect(requestDialog).toBeVisible();
    await expect
      .poll(async () =>
        requestDialog.evaluate((dialogEl) => {
          const rect = dialogEl.getBoundingClientRect();
          return (
            dialogEl.parentElement === document.body &&
            rect.width >= window.innerWidth - 1 &&
            rect.height >= window.innerHeight - 1
          );
        }),
      )
      .toBe(true);

    let checkedGalleryControls = 0;
    for (const locator of [
      main.getByText(/^\d+\s*\/\s*\d+$/),
      main.getByRole('button', { name: 'Foto sebelumnya' }),
      main.getByRole('button', { name: 'Foto berikutnya' }),
    ]) {
      if ((await locator.count()) > 0 && (await locator.first().isVisible())) {
        await locator
          .first()
          .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        const box = await locator.first().boundingBox();
        if (box) {
          checkedGalleryControls += 1;
          const coveredByModal = await requestDialog.evaluate(
            (dialogEl, point) => {
              const hit = document.elementFromPoint(point.x, point.y);
              return hit !== null && dialogEl.contains(hit);
            },
            { x: box.x + box.width / 2, y: box.y + box.height / 2 },
          );
          expect(coveredByModal).toBe(true);
        }
      }
    }
    expect(checkedGalleryControls).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Tutup jendela modal' }).click();

    // Cek card pakaian di lemari: Poin Sirkularitas default minimized, aksi mobile di bawah filter, tombol Edit & Akhiri Masa Pakai
    await page.goto('/wardrobe');
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;

    const circularityToggle = page.getByTestId('circularity-toggle-btn');
    await expect(circularityToggle).toBeVisible({ timeout: 15000 });
    await expect(circularityToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText(/Koleksi Lencana Sirkularitas/i)).toHaveCount(0);
    await circularityToggle.click();
    await expect(circularityToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText(/Koleksi Lencana Sirkularitas/i)).toBeVisible();
    await circularityToggle.click();
    await expect(circularityToggle).toHaveAttribute('aria-expanded', 'false');

    if (isMobile) {
      await expect(page.locator('header.trce-glass-header')).toHaveCount(0);
      const bottomNav = page.locator('nav[aria-label="Navigasi bawah konsumen"]');
      await expect(bottomNav).toBeVisible();

      const navLabels = [
        'Lemari',
        'Permintaan',
        'Buat Kartu Pakaian',
        'Jelajah',
        'Profil & Keamanan',
      ];
      let prevX = -Infinity;
      for (const label of navLabels) {
        const navBox = await bottomNav
          .getByRole('link', { name: label, exact: true })
          .boundingBox();
        expect(navBox).not.toBeNull();
        if (navBox) {
          expect(navBox.x).toBeGreaterThan(prevX);
          prevX = navBox.x;
        }
      }

      const mobileFilterActions = page.getByTestId('mobile-wardrobe-filter-actions');
      await expect(mobileFilterActions).toBeVisible();
      await expect(mobileFilterActions.getByRole('link')).toHaveCount(2);
      await expect(mobileFilterActions.getByRole('link', { name: 'Listing Saya' })).toBeVisible();
      await expect(mobileFilterActions.getByRole('link', { name: 'Titik Kumpul' })).toBeVisible();
      const filterStatusBox = await page
        .getByRole('button', { name: 'Di Lemari', exact: true })
        .boundingBox();
      const filterActionsBox = await mobileFilterActions.boundingBox();
      expect(filterStatusBox).not.toBeNull();
      expect(filterActionsBox).not.toBeNull();
      expect(filterActionsBox!.y).toBeGreaterThanOrEqual(
        filterStatusBox!.y + filterStatusBox!.height - 1,
      );
    }

    const activeFilterResponse = page.waitForResponse(
      (res) => res.url().includes('/v1/garments') && res.url().includes('status=active'),
    );
    await page.getByRole('button', { name: 'Di Lemari', exact: true }).click();
    await activeFilterResponse;
    const firstCard = page.getByTestId('garment-card').first();
    await expect(firstCard).toBeVisible({ timeout: 15000 });
    await expect(firstCard.getByRole('button', { name: /Edit/i })).toBeVisible();
    await expect(firstCard.getByRole('link', { name: /Akhiri Masa Pakai/i })).toBeVisible();

    await firstCard.getByRole('button', { name: /Edit/i }).click();
    const editDialog = page.getByRole('dialog', { name: /Edit Pakaian/i });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.locator('#edit-size')).toBeVisible();
    await expect(editDialog.locator('#edit-color')).toBeVisible();
    await editDialog.getByRole('button', { name: 'Batal' }).click();

    await firstCard.locator('h3').click();
    await expect(page).toHaveURL(/\/wardrobe\/g\/TR-[0-9A-Z]{8}$/, { timeout: 15000 });

    // Buka menu Profil & Keamanan (melalui bottom navbar pada mobile) untuk edit nama, sandi, dan tombol Keluar
    if (isMobile) {
      await page
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/profile"]')
        .click();
      await expect(page).toHaveURL(/\/wardrobe\/profile$/, { timeout: 15000 });
    } else {
      await page.goto('/wardrobe/profile');
    }
    await expect(page.getByRole('heading', { name: /Profil & Keamanan/i })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator('#profile-display-name')).toBeVisible();
    await expect(page.locator('#new-password')).toBeVisible();
    await expect(page.locator('main#main-content button:has-text("Keluar")')).toBeVisible();

    await page.goto('/wardrobe/e0600000-0000-4000-8000-000000000036/end-of-life');
    await page.getByRole('button', { name: /Daftar/i }).click();
    await expect(page.getByText(/Bank Sampah Induk Berkah Hijau/i).first()).toBeVisible({
      timeout: 15000,
    });
  });
});
