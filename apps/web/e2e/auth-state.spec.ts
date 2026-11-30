import { test, expect } from '@playwright/test';
import { E2E_FIXTURES } from './fixtures';

test.describe('Auth State, Role-Separated Views & Sign-Out Only (T3 · B1 · B2)', () => {
  test('Consumer: rute & navbar tetap khusus consumer saat Jelajah/Titik Kumpul dan hanya ada Keluar', async ({
    page,
  }) => {
    const isMobile = page.viewportSize() ? page.viewportSize()!.width < 768 : false;

    // 1. Login sebagai Consumer -> masuk ke /wardrobe (ConsumerShell)
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });

    // 2. Desktop: panel akun inline "Keluar" (tanpa dropdown); Mobile: bottom navbar tanpa header atas
    if (isMobile) {
      await expect(page.locator('header.trce-glass-header')).toHaveCount(0);
      await expect(page.locator('nav[aria-label="Navigasi bawah konsumen"]')).toBeVisible();
    } else {
      await expect(page.locator('#account-menu-button')).toBeVisible();
      await expect(page.locator('#account-menu-button')).not.toHaveAttribute('aria-haspopup');
      await expect(
        page.locator('aside .gn-sidebar-footer button:has-text("Keluar")'),
      ).toBeVisible();
      await expect(page.getByText(/Ganti Akun/i)).toHaveCount(0);
    }

    // 3. Klik tombol Jelajah di navbar consumer -> URL /wardrobe/explore, TETAP memakai navigasi consumer
    if (isMobile) {
      await page
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/explore"]')
        .click();
    } else {
      await page
        .locator('nav[aria-label="Navigasi utama konsumen"] a[href="/wardrobe/explore"]')
        .click();
    }
    await expect(page).toHaveURL(/\/wardrobe\/explore$/, { timeout: 15000 });
    if (isMobile) {
      await expect(
        page.locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe"]'),
      ).toBeVisible();
    } else {
      await expect(
        page.locator('nav[aria-label="Navigasi utama konsumen"] a[href="/wardrobe"]'),
      ).toBeVisible();
      await expect(page.locator('header nav[aria-label="Navigasi Utama"]')).toHaveCount(0);
    }

    // 4. Mengunjungi / saat sudah login mengarahkan kembali ke tampilan peran (/wardrobe)
    await page.goto('/');
    await expect(page).toHaveURL(/\/wardrobe$/, { timeout: 15000 });

    // 5. Buka /login saat sudah login -> hanya ada Lanjut ke Lemari Pakaian dan Keluar (tanpa ganti akun)
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Anda Sudah Masuk/i })).toBeVisible();
    await expect(page.locator('a:has-text("Lanjut ke Lemari Pakaian")')).toBeVisible();
    await expect(page.getByText(/Ganti Akun|akun lain/i)).toHaveCount(0);

    const signOutBtn = page.getByRole('button', { name: 'Keluar', exact: true });
    await expect(signOutBtn).toBeVisible();
    await signOutBtn.click();

    // Setelah keluar, form login tampil kembali dan / kembali menjadi landing page tamu
    await expect(page.locator('input#email')).toBeVisible({ timeout: 15000 });
    await page.goto('/');
    await expect(page.locator('header #account-menu-button')).toHaveCount(0);
    await expect(page.locator('header a[href="/login"]')).toBeVisible();
  });

  test('Collector: tetap di tampilan Panel Petugas saat membuka Batch/Recycler & hanya ada Keluar', async ({
    page,
  }) => {
    const isMobile = page.viewportSize() ? page.viewportSize()!.width < 768 : false;

    // 1. Login sebagai Collector -> masuk ke /collector
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.collectorEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/collector/, { timeout: 15000 });
    await expect(page.locator('#account-menu-button')).toBeVisible();

    // 2. Pastikan menu Batch & Portal Recycler berjalan di CollectorShell tanpa navbar desktop
    if (!isMobile) {
      await expect(page.locator('header.trce-glass-header')).toBeHidden();
      await page
        .locator('nav[aria-label="Navigasi mode petugas"] a[href="/collector/batches"]')
        .click();
      await expect(page).toHaveURL(/\/collector\/batches$/, { timeout: 15000 });
      await expect(page.locator('nav[aria-label="Navigasi mode petugas"]')).toBeVisible();

      await page
        .locator('nav[aria-label="Navigasi mode petugas"] a[href="/collector/recycler"]')
        .click();
      await expect(page).toHaveURL(/\/collector\/recycler$/, { timeout: 15000 });
      await expect(page.locator('nav[aria-label="Navigasi mode petugas"]')).toBeVisible();
    }

    // 3. Mengunjungi / saat sudah login mengarahkan kembali ke /collector
    await page.goto('/');
    await expect(page).toHaveURL(/\/collector$/, { timeout: 15000 });

    // 4. Buka /login saat sudah login -> hanya ada Keluar (tanpa ganti akun)
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Anda Sudah Masuk/i })).toBeVisible();
    await expect(page.locator('a:has-text("Lanjut ke Panel Petugas")')).toBeVisible();
    await expect(page.getByText(/Ganti Akun|akun lain/i)).toHaveCount(0);

    await page.getByRole('button', { name: 'Keluar', exact: true }).click();
    await expect(page.locator('input#email')).toBeVisible({ timeout: 15000 });
  });

  test('Admin: verifikasi tampilan khusus admin saat kredensial admin tersedia', async ({
    page,
  }) => {
    const adminPassword = process.env.E2E_ADMIN_PASSWORD;
    if (!adminPassword) {
      test.skip(true, 'E2E_ADMIN_PASSWORD belum diset pada environment lokal');
      return;
    }

    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.adminEmail);
    await page.fill('input#password', adminPassword);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/admin/, { timeout: 15000 });
    await expect(page.locator('#account-menu-button')).toBeVisible();

    await page.goto('/');
    await expect(page).toHaveURL(/\/admin\/drop-points$/, { timeout: 15000 });
    await expect(page.locator('nav[aria-label="Navigasi admin platform"]')).toBeVisible();
  });

  test('Multi-Tab Sync: perubahan sesi di Tab A terrefleksi secara reaktif di Tab B', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    // 1. Buka landing page di Tab B sebagai tamu
    await pageB.goto('/');
    await expect(pageB.locator('header a[href="/login"]')).toBeVisible();

    // 2. Login di Tab A
    await pageA.goto('/login');
    await pageA.fill('input#email', E2E_FIXTURES.consumerEmail);
    await pageA.fill('input#password', E2E_FIXTURES.demoPassword);
    await pageA.click('button[type="submit"]');
    await expect(pageA).toHaveURL(/\/wardrobe/, { timeout: 15000 });

    // 3. Reload Tab B -> terarah ke tampilan peran & status akun terbarui
    await pageB.reload();
    await expect(pageB).toHaveURL(/\/wardrobe/, { timeout: 15000 });
    const isTabBMobile = (pageB.viewportSize()?.width ?? 1280) < 768;
    if (isTabBMobile) {
      await expect(pageB.locator('nav[aria-label="Navigasi bawah konsumen"]')).toBeVisible();
    } else {
      await expect(pageB.locator('#account-menu-button')).toBeVisible();
    }

    // 4. Logout di Tab A
    const isTabAMobile = (pageA.viewportSize()?.width ?? 1280) < 768;
    if (isTabAMobile) {
      await pageA
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/profile"]')
        .click();
      await expect(pageA).toHaveURL(/\/wardrobe\/profile$/, { timeout: 15000 });
    }
    await pageA.locator('button:has-text("Keluar"):visible').first().click();
    await expect(pageA).toHaveURL(/\/login/, { timeout: 15000 });

    // 5. Reload Tab B -> kembali ke status tamu (login required di /wardrobe) & / tampil tamu
    await pageB.reload();
    await expect(pageB).toHaveURL(/\/login/, { timeout: 15000 });
    await pageB.goto('/');
    await expect(pageB.locator('header a[href="/login"]')).toBeVisible();

    await context.close();
  });

  test('Tamu membuka /recycler dan /recycler/manifests/[id] tidak melihat data (D17)', async ({
    page,
  }) => {
    await page.goto('/recycler');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('input#email')).toBeVisible();
    await expect(page.locator('text=Verifikasi Manifest')).toHaveCount(0);

    await page.goto('/recycler/manifests/batch-test-123');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('input#email')).toBeVisible();
  });

  test('Consumer membuka /collector dan /admin melihat halaman Anda Tidak Punya Akses tanpa opsi ganti akun (D17)', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });

    await page.goto('/collector');
    await expect(page.getByRole('heading', { name: /Anda Tidak Punya Akses/i })).toBeVisible();
    await expect(page.locator('a:has-text("Ke Beranda Konsumen")')).toBeVisible();
    await expect(page.getByText(/Ganti Akun/i)).toHaveCount(0);
    await expect(page.locator('text=Daftar Batch Titik Kumpul')).toHaveCount(0);

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Anda Tidak Punya Akses/i })).toBeVisible();
    await expect(page.locator('a:has-text("Ke Beranda Konsumen")')).toBeVisible();

    await page.goto('/recycler');
    await expect(page.getByRole('heading', { name: /Anda Tidak Punya Akses/i })).toBeVisible();
    await expect(page.locator('a:has-text("Ke Beranda Konsumen")')).toBeVisible();
  });

  test('Collector membuka /admin melihat akses ditolak dan dapat membuka /recycler di CollectorShell (D17)', async ({
    page,
  }) => {
    const isMobile = page.viewportSize() ? page.viewportSize()!.width < 640 : false;

    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.collectorEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/collector/, { timeout: 15000 });

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Anda Tidak Punya Akses/i })).toBeVisible();
    await expect(page.locator('a:has-text("Ke Beranda Petugas")')).toBeVisible();

    await page.goto('/recycler');
    await expect(page.getByRole('heading', { name: /Anda Tidak Punya Akses/i })).toHaveCount(0);
    await expect(page).toHaveURL(/\/recycler/);
    if (!isMobile) {
      await expect(page.locator('nav[aria-label="Navigasi mode petugas"]')).toBeVisible();
    }
  });

  test('Parameter redirect next: target eksternal diabaikan dan target internal tetap memakai shell peran', async ({
    page,
  }) => {
    const isMobile = page.viewportSize() ? page.viewportSize()!.width < 768 : false;

    await page.goto('/login?next=https://evil.com');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });

    if (isMobile) {
      await page
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/profile"]')
        .click();
      await expect(page).toHaveURL(/\/wardrobe\/profile$/, { timeout: 15000 });
    }
    await page.locator('button:has-text("Keluar"):visible').first().click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15000 });

    await page.goto('/login?next=%2Fexplore');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/explore/, { timeout: 15000 });
    if (!isMobile) {
      await expect(page.locator('nav[aria-label="Navigasi utama konsumen"]')).toBeVisible();
    }
  });

  test('Menu dan fitur tersembunyi sesuai hak akses peran (Tamu, Consumer, Collector)', async ({
    page,
    isMobile,
  }) => {
    // 1. Tamu di landing page tidak melihat menu /recycler
    await page.goto('/');
    await expect(page.locator('footer a[href="/explore"]')).toBeVisible();
    await expect(page.locator('header a[href="/recycler"]')).toHaveCount(0);
    await expect(page.locator('footer a[href="/recycler"]')).toHaveCount(0);
    if (isMobile) {
      await page.getByTestId('staggered-menu-toggle').click();
      await expect(page.locator('nav[aria-label="Navigasi seluler Trce"]')).toBeVisible();
      await expect(
        page.locator('nav[aria-label="Navigasi seluler Trce"] a[href="/recycler"]'),
      ).toHaveCount(0);
      await page.getByRole('button', { name: 'Tutup menu' }).click();
    }

    // 2. Login sebagai Consumer -> hanya fitur consumer (tanpa collector/admin/recycler/ganti akun)
    await page.goto('/login');
    await page.fill('input#email', E2E_FIXTURES.consumerEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });
    await expect(page.locator('a[href="/collector"]')).toHaveCount(0);
    await expect(page.locator('a[href="/admin/drop-points"]')).toHaveCount(0);
    await expect(page.getByText(/Ganti Akun/i)).toHaveCount(0);

    // 3. Consumer juga bisa membuka halaman /wardrobe/listings dan melihat Listing Saya
    if (isMobile) {
      await page
        .locator('[data-testid="mobile-wardrobe-filter-actions"] a[href="/wardrobe/listings"]')
        .click();
    } else {
      await page
        .locator('nav[aria-label="Navigasi utama konsumen"] a[href="/wardrobe/listings"]')
        .click();
    }
    await expect(page).toHaveURL(/\/wardrobe\/listings$/, { timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/Listing Saya/i);

    // 4. Logout lalu login sebagai Collector -> melihat menu Portal Recycler di CollectorShell, TANPA Mode Konsumen
    if (isMobile) {
      await page
        .locator('nav[aria-label="Navigasi bawah konsumen"] a[href="/wardrobe/profile"]')
        .click();
      await expect(page).toHaveURL(/\/wardrobe\/profile$/, { timeout: 15000 });
    }
    await page.locator('button:has-text("Keluar"):visible').first().click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15000 });

    await page.fill('input#email', E2E_FIXTURES.collectorEmail);
    await page.fill('input#password', E2E_FIXTURES.demoPassword);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/collector/, { timeout: 15000 });

    if (!isMobile) {
      await expect(
        page.locator('nav[aria-label="Navigasi mode petugas"] a[href="/collector/recycler"]'),
      ).toBeVisible({ timeout: 15000 });
      await expect(page.locator('a[href="/wardrobe"]')).toHaveCount(0);
      await expect(page.getByText(/Buka Mode Konsumen/i)).toHaveCount(0);
    } else {
      await page.click('#account-menu-button');
      await expect(page.getByText(/Buka Mode Konsumen/i)).toHaveCount(0);
      await page.keyboard.press('Escape');
    }

    // Collector tidak lagi diizinkan mengakses area konsumen (/wardrobe)
    await page.goto('/wardrobe');
    await expect(page.getByText(/Anda Tidak Punya Akses/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Beralih ke Mode Konsumen/i)).toHaveCount(0);
  });
});
