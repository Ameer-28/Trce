import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { UserProfile } from '@/lib/use-me';
import { formatSupabaseAuthError } from '@/features/auth/components/liquid-glass-auth-view';
import LoginPage from './page';

let mockMeData: {
  user: UserProfile | null;
  isLoading: boolean;
} = {
  user: null,
  isLoading: false,
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/login',
}));

vi.mock('@/lib/use-me', () => ({
  useMe: () => mockMeData,
}));

vi.mock('@/lib/use-session', () => ({
  useSession: () => ({
    session: null,
    isLoading: false,
    clearSessionState: vi.fn(),
  }),
  performSignOut: vi.fn(),
}));

function renderLoginPage() {
  const queryClient = new QueryClient();
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <LoginPage />
    </QueryClientProvider>,
  );
}

describe('Halaman Login UX Ramah & Transisi Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merender sapaan ramah Selamat datang kembali, label mengambang, shortcut adaptif tanpa tombol simulasi', () => {
    mockMeData = { user: null, isLoading: false };
    const html = renderLoginPage();

    expect(html).toContain('Selamat datang kembali');
    expect(html).not.toContain('>LOGIN<');
    expect(html).toContain('type="email"');
    expect(html).toContain('inputMode="email"');
    expect(html).toContain('autoComplete="email"');
    expect(html).toContain('type="password"');
    expect(html).toContain('autoComplete="current-password"');
    expect(html).toContain('Tampilkan kata sandi');
    expect(html).toContain('Lanjut dengan Google');
    expect(html).toContain('data-testid="shortcut-google" class="flex w-full');
    expect(html).not.toContain('Masuk dengan Sidik Jari');
    expect(html).not.toContain('data-testid="shortcut-biometric"');
    expect(html).not.toContain('data-testid="simulate-wrong-password"');
    expect(html).not.toContain('data-testid="simulate-success-login"');
    expect(html).toContain('data-testid="back-link"');
    expect(html).not.toContain('Anda Sudah Masuk');
  });

  it('merender kartu status masuk dengan tombol lanjut dan tombol Keluar saja saat sudah login', () => {
    mockMeData = {
      user: {
        id: 'usr-consumer-99',
        email: 'consumer@trce.demo',
        display_name: 'Budi Santoso',
        role: 'consumer',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      isLoading: false,
    };

    const html = renderLoginPage();

    expect(html).toContain('Anda Sudah Masuk');
    expect(html).toContain('Budi Santoso');
    expect(html).toContain('Lanjut ke');
    expect(html).toContain('Lemari Pakaian');
    expect(html).toContain('href="/wardrobe"');
    expect(html).toContain('Keluar');
    expect(html).not.toContain('Ganti Akun');
    expect(html).not.toContain('type="password"');
  });

  it('merender kartu status masuk untuk peran collector mengarah ke Panel Petugas', () => {
    mockMeData = {
      user: {
        id: 'usr-collector-99',
        email: 'collector@trce.demo',
        display_name: 'Pak Dedi',
        role: 'collector',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      isLoading: false,
    };

    const html = renderLoginPage();

    expect(html).toContain('Anda Sudah Masuk');
    expect(html).toContain('Pak Dedi');
    expect(html).toContain('Panel Petugas');
    expect(html).toContain('href="/collector"');
    expect(html).toContain('Keluar');
  });

  it('menerjemahkan error Supabase Auth seperti email rate limit exceeded ke Bahasa Indonesia', () => {
    expect(formatSupabaseAuthError('email rate limit exceeded', 'Fallback')).toContain(
      'Terlalu banyak permintaan email',
    );
    expect(formatSupabaseAuthError('User already registered', 'Fallback')).toContain(
      'sudah terdaftar',
    );
    expect(formatSupabaseAuthError('Email not confirmed', 'Fallback')).toContain(
      'belum dikonfirmasi',
    );
    expect(formatSupabaseAuthError(undefined, 'Fallback pesan')).toBe('Fallback pesan');
  });
});
