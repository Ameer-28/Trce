import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { UserProfile } from '@/lib/use-me';
import RegisterPage from './page';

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
  usePathname: () => '/register',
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

function renderRegisterPage() {
  const queryClient = new QueryClient();
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <RegisterPage />
    </QueryClientProvider>,
  );
}

describe('Register Page unified layout & D14 (matching /login)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merender header, BackLink, dan form registrasi bergaya sama dengan /login', () => {
    mockMeData = { user: null, isLoading: false };
    const html = renderRegisterPage();

    expect(html).toContain('Buat Akun Trce');
    expect(html).toContain('id="displayName"');
    expect(html).toContain('type="email"');
    expect(html).toContain('type="password"');
    expect(html).toContain('data-testid="back-link"');
    expect(html).toContain('Daftar dengan Google');
    expect(html).not.toContain('Anda Sudah Masuk');
  });

  it('merender kartu status masuk tanpa fitur ganti akun (hanya Keluar) saat sudah masuk', () => {
    mockMeData = {
      user: {
        id: 'usr-consumer-99',
        email: 'consumer@trce.demo',
        display_name: 'Rina Mahasiswi',
        role: 'consumer',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      isLoading: false,
    };

    const html = renderRegisterPage();

    expect(html).toContain('Anda Sudah Masuk');
    expect(html).toContain('Rina Mahasiswi');
    expect(html).toContain('href="/wardrobe"');
    expect(html).toContain('Keluar');
    expect(html).not.toContain('Ganti Akun');
    expect(html).not.toContain('akun lain');
  });
});
