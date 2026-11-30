import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import { E2E_FIXTURES } from './fixtures';

const SAMPLE_WIZARD_PHOTO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../public/garments/kemeja-linen-putih.jpg',
);

test.describe('Garment Form Characterization (Langkah 7a)', () => {
  test.beforeEach(async ({ page }) => {
    // Login as consumer and navigate to wardrobe
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });
  });

  test('Karakterisasi 7a: wizard steps, validasi nama, total serat 100, sumber unknown, dan tombol kembali/batal', async ({
    page,
  }) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;

    // Buka form pembuatan pakaian (modal di desktop, rute /wardrobe/new via tombol + bottom nav di mobile)
    if (isMobile) {
      await page
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/new"]')
        .click();
      await expect(page).toHaveURL(/\/wardrobe\/new$/, { timeout: 15000 });
    } else {
      await page.click('button:has-text("Buat Kartu Pakaian")');
    }

    const modal = isMobile ? page.locator('main#main-content') : page.locator('div[role="dialog"]');
    await expect(modal).toBeVisible();

    // 1. Render Langkah 1: Informasi Dasar
    await expect(modal.getByText(/Langkah 1 dari 3/i)).toBeVisible();
    await expect(modal.getByText(/Informasi Dasar/i)).toBeVisible();
    await expect(modal.locator('input#name')).toBeVisible();
    await expect(modal.locator('#category')).toBeVisible();

    // 2. Validasi field pada Langkah 1: Coba Lanjutkan tanpa nama
    await modal.locator('button:has-text("Lanjutkan")').click();
    // Harus tetap di Langkah 1 dan menampilkan pesan error
    await expect(modal.getByText(/Langkah 1 dari 3/i)).toBeVisible();
    await expect(modal.locator('#name-error')).toBeVisible();

    // 3. Tombol Batal pada Langkah 1
    await modal.locator('button:has-text("Batal")').click();
    if (isMobile) {
      await expect(page).toHaveURL(/\/wardrobe$/, { timeout: 15000 });
      await page
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/new"]')
        .click();
      await expect(page).toHaveURL(/\/wardrobe\/new$/, { timeout: 15000 });
    } else {
      await expect(modal).not.toBeVisible();
      await page.click('button:has-text("Buat Kartu Pakaian")');
      await expect(modal).toBeVisible();
    }

    // Isi Langkah 1 secara valid + wajib unggah foto
    await modal.locator('input#name').fill('Kemeja Karakterisasi Uji');
    await modal.locator('#category').click();
    await page.locator('[role="listbox"] [role="option"][data-value="top"]').click();
    await modal.locator('#condition').click();
    await page.locator('[role="listbox"] [role="option"][data-value="wearable"]').click();
    await modal.locator('button:has-text("Lanjutkan")').click();
    await expect(modal.getByText(/Foto pakaian wajib diunggah\./i)).toBeVisible();
    await modal
      .locator('input[data-testid="garment-photo-input"]')
      .setInputFiles(SAMPLE_WIZARD_PHOTO);
    await modal.locator('button:has-text("Lanjutkan")').click();

    // 4. Render Langkah 2: Bahan & Komposisi
    await expect(modal.getByText(/Langkah 2 dari 3/i)).toBeVisible();
    await expect(modal.getByText(/Bahan & Komposisi/i)).toBeVisible();
    await expect(modal.getByText(/Asal Sumber Data Komposisi/i)).toBeVisible();

    // 5. Tombol Kembali pada Langkah 2 -> kembali ke Langkah 1
    await modal.locator('button:has-text("Kembali")').click();
    await expect(modal.getByText(/Langkah 1 dari 3/i)).toBeVisible();
    await expect(modal.locator('input#name')).toHaveValue('Kemeja Karakterisasi Uji');

    // Lanjutkan kembali ke Langkah 2
    await modal.locator('button:has-text("Lanjutkan")').click();
    await expect(modal.getByText(/Langkah 2 dari 3/i)).toBeVisible();

    // 6. Validasi Total Serat Harus 100%
    // Ubah persentase serat pertama menjadi 50%
    const fiberPctInput = modal.locator('input[type="number"]').first();
    await fiberPctInput.fill('50');
    await expect(modal.getByText(/Kurang 50% lagi/i)).toBeVisible();
    await modal.locator('button:has-text("Lanjutkan")').click();
    // Tetap di Langkah 2 karena total serat bukan 100%
    await expect(modal.getByText(/Langkah 2 dari 3/i)).toBeVisible();

    // 7. Sumber data "Tidak Tahu" menyembunyikan editor serat
    await modal.locator('label:has-text("Tidak Tahu")').click();
    await expect(modal.getByText(/Komposisi Tidak Diisi/i)).toBeVisible();
    await expect(modal.locator('button:has-text("Tambah Serat")')).toHaveCount(0);

    // Dengan "Tidak Tahu", klik Lanjutkan langsung menuju ke Langkah 3
    await modal.locator('button:has-text("Lanjutkan")').click();
    await expect(modal.getByText(/Langkah 3 dari 3/i)).toBeVisible();
    await expect(modal.getByText(/Tidak Diketahui/i).first()).toBeVisible();

    // 8. Tombol Kembali pada Langkah 3 -> kembali ke Langkah 2
    await modal.locator('button:has-text("Kembali")').click();
    await expect(modal.getByText(/Langkah 2 dari 3/i)).toBeVisible();

    // 9. Kembalikan ke "Label Pakaian", gunakan preset "+ 100% Katun"
    await modal.locator('label:has-text("Label Pakaian")').click();
    await modal.locator('button:has-text("+ 100% Katun")').click();
    await expect(modal.getByText(/Total tepat 100%/i)).toBeVisible();

    // Lanjutkan ke Langkah 3 dengan komposisi 100% Katun
    await modal.locator('button:has-text("Lanjutkan")').click();
    await expect(modal.getByText(/Langkah 3 dari 3/i)).toBeVisible();
    await expect(modal.getByText(/Selulosa Murni/i).first()).toBeVisible();
    await expect(modal.getByText(/Kemeja Karakterisasi Uji/i)).toBeVisible();
  });
});
