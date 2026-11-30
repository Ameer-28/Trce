import { test, expect } from '@playwright/test';
import { E2E_FIXTURES } from './fixtures.js';

test.describe('Login UX, Humane Error Handling & Dashboard Transition', () => {
  test('Menampilkan sapaan ramah, label mengambang, shortcut sesuai perangkat, pesan error manusiawi, dan transisi ke dashboard', async ({
    page,
  }) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
    await page.goto('/login', { waitUntil: 'networkidle' });

    // 1. Sapaan ramah tanpa judul kaku LOGIN dan tanpa panel simulasi uji alur
    const h1 = page.locator('h1');
    await expect(h1).toHaveText('Selamat datang kembali');
    await expect(page.getByText(/^LOGIN$/)).toHaveCount(0);
    await expect(page.getByText(/Simulasi Uji Alur/i)).toHaveCount(0);
    await expect(page.getByTestId('simulate-wrong-password')).toHaveCount(0);
    await expect(page.getByTestId('simulate-success-login')).toHaveCount(0);

    // Pada mobile, seluruh form terlihat langsung di layar tanpa perlu scroll
    if (isMobile) {
      const mobileFit = await page.evaluate(() => {
        const submitBtn = document.querySelector('button[type="submit"]');
        const rect = submitBtn?.getBoundingClientRect();
        return {
          submitBottom: rect?.bottom ?? 9999,
          viewportHeight: window.innerHeight,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(mobileFit.scrollWidth).toBeLessThanOrEqual(mobileFit.innerWidth);
      expect(mobileFit.submitBottom).toBeLessThanOrEqual(mobileFit.viewportHeight);
    }

    // 2. Atribut mobile email keyboard & autofill + eye toggle password
    const emailInput = page.locator('input#email');
    const passwordInput = page.locator('input#password');
    await expect(emailInput).toHaveAttribute('type', 'email');
    await expect(emailInput).toHaveAttribute('inputmode', 'email');
    await expect(emailInput).toHaveAttribute('autocomplete', 'email');
    await expect(passwordInput).toHaveAttribute('autocomplete', 'current-password');

    const eyeButton = page.getByRole('button', { name: 'Tampilkan kata sandi' });
    await eyeButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Sembunyikan kata sandi' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'password');

    // 3. Hanya satu tombol cepat sesuai perangkat + klik Google meminta pengisian nama tampilan
    const googleShortcut = page.getByTestId('shortcut-google');
    const bioShortcut = page.getByTestId('shortcut-biometric');
    if (isMobile) {
      await expect(bioShortcut).toBeVisible();
      await expect(googleShortcut).toBeHidden();
    } else {
      await expect(googleShortcut).toBeVisible();
      await expect(bioShortcut).toBeHidden();
      await googleShortcut.click();
      const googleModal = page.getByTestId('google-name-modal');
      await expect(googleModal).toBeVisible();
      await expect(googleModal.locator('#google-display-name')).toBeVisible();
      await googleModal.getByRole('button', { name: 'Batal' }).click();
      await expect(googleModal).toBeHidden();
    }

    // 4. Password salah -> mempertahankan email, pesan solusi + reset lewat email, fokus & seleksi teks password
    await emailInput.fill(E2E_FIXTURES.consumerEmail);
    await passwordInput.fill('salah123');
    await page.locator('button[type="submit"]').click();

    const errorAlert = page.locator('#login-error-alert');
    await expect(errorAlert).toBeVisible({ timeout: 10000 });
    await expect(errorAlert).toContainText(
      'Password-nya belum cocok. Coba lagi atau reset lewat email.',
    );
    await expect(emailInput).toHaveValue(E2E_FIXTURES.consumerEmail);

    const focusAndSelection = await page.evaluate(() => {
      const pw = document.getElementById('password') as HTMLInputElement | null;
      return {
        isFocused: document.activeElement === pw,
        selectionStart: pw?.selectionStart ?? -1,
        selectionEnd: pw?.selectionEnd ?? -1,
        length: pw?.value.length ?? 0,
      };
    });
    expect(focusAndSelection.isFocused).toBe(true);
    expect(focusAndSelection.length).toBeGreaterThan(0);
    expect(focusAndSelection.selectionStart).toBe(0);
    expect(focusAndSelection.selectionEnd).toBe(focusAndSelection.length);

    // Tautan reset lewat email dapat diklik
    await page.getByRole('button', { name: 'reset lewat email' }).click();
    await expect(page.getByTestId('reset-password-panel')).toBeVisible();
    await expect(page.locator('input#reset-email')).toHaveValue(E2E_FIXTURES.consumerEmail);
    await page.getByRole('button', { name: /Kembali ke form masuk/i }).click();

    // 5. Masuk dengan kredensial valid -> beralih ke Dashboard Lemari Pakaian dengan sapaan personal
    await emailInput.fill(E2E_FIXTURES.consumerEmail);
    await passwordInput.fill(E2E_FIXTURES.demoPassword);
    await page.locator('button[type="submit"]').click();

    await expect(page).toHaveURL(/\/wardrobe/, { timeout: 15000 });
    await expect(page.getByTestId('dashboard-personal-greeting')).toContainText('Halo,', {
      timeout: 10000,
    });
    await expect(page.getByTestId('garment-card').first()).toBeVisible({ timeout: 15000 });
  });
});
