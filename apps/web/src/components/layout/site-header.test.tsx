import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import type { UserRole } from '@trce/shared';
import type { UserProfile } from '@/lib/use-me';
import { SiteHeader } from './site-header';
import { resolveNavbarSearchTarget } from './site-header-search';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

let mockSessionState: {
  session: Session | null;
  isLoading: boolean;
  clearSessionState: () => void;
} = {
  session: null,
  isLoading: false,
  clearSessionState: vi.fn(),
};

let mockMeState: {
  user: UserProfile | null;
  role: UserRole | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
} = {
  user: null,
  role: null,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('@/lib/use-session', () => ({
  useSession: () => mockSessionState,
  performSignOut: vi.fn(),
}));

vi.mock('@/lib/use-me', () => ({
  useMe: () => mockMeState,
  MOCK_USERS: {},
  getActiveMockRole: () => null,
}));

function createTestSession(userId: string): Session {
  return {
    access_token: `token-${userId}`,
    refresh_token: `refresh-${userId}`,
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: userId,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-01-01',
    },
  };
}

function renderHeader(variant: 'dark' | 'light' = 'light') {
  const queryClient = new QueryClient();
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <SiteHeader variant={variant} />
    </QueryClientProvider>,
  );
}

describe('SiteHeader Component (T2 · B1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merender skeleton netral saat autentikasi sedang memuat untuk mencegah flickering', () => {
    mockSessionState = { session: null, isLoading: true, clearSessionState: vi.fn() };
    mockMeState = { user: null, role: null, isLoading: true, isError: false, refetch: vi.fn() };

    const html = renderHeader('light');
    expect(html).toContain('aria-label="Memuat status akun..."');
    expect(html).toContain('animate-pulse');
    expect(html).not.toContain('Masuk');
    expect(html).not.toContain('account-menu-button');
    expect(html).not.toContain('href="/recycler"');
  });

  it('merender tombol Masuk dan Daftar saat pengguna adalah tamu (belum login)', () => {
    mockSessionState = { session: null, isLoading: false, clearSessionState: vi.fn() };
    mockMeState = { user: null, role: null, isLoading: false, isError: false, refetch: vi.fn() };

    const html = renderHeader('light');
    expect(html).toContain('href="/login"');
    expect(html).toContain('Masuk');
    expect(html).toContain('href="/register"');
    expect(html).toContain('Daftar');
    expect(html).not.toContain('account-menu-button');
    expect(html).not.toContain('href="/recycler"');
  });

  it('merender tombol Buka Lemari dan AccountMenu saat login sebagai consumer', () => {
    mockSessionState = {
      session: createTestSession('usr-1'),
      isLoading: false,
      clearSessionState: vi.fn(),
    };
    mockMeState = {
      user: {
        id: 'usr-1',
        email: 'consumer@trce.demo',
        display_name: 'Rina Konsumen',
        role: 'consumer',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      role: 'consumer',
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderHeader('light');
    expect(html).toContain('Buka Lemari');
    expect(html).toContain('href="/wardrobe"');
    expect(html).toContain('Rina Konsumen');
    expect(html).toContain('id="account-menu-button"');
    expect(html).not.toContain('href="/login"');
    expect(html).not.toContain('href="/recycler"');
  });

  it('merender tombol Panel Petugas dan badge collector saat login sebagai collector', () => {
    mockSessionState = {
      session: createTestSession('usr-2'),
      isLoading: false,
      clearSessionState: vi.fn(),
    };
    mockMeState = {
      user: {
        id: 'usr-2',
        email: 'collector@trce.demo',
        display_name: 'Pak Dedi',
        role: 'collector',
        operator_drop_point_name: 'Bank Sampah Berkah',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      role: 'collector',
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderHeader('dark');
    expect(html).toContain('Panel Petugas');
    expect(html).toContain('href="/collector"');
    expect(html).toContain('Pak Dedi');
    expect(html).toContain('id="account-menu-button"');
    expect(html).toContain('href="/recycler"');
  });

  it('merender tombol Panel Admin saat login sebagai administrator', () => {
    mockSessionState = {
      session: createTestSession('usr-3'),
      isLoading: false,
      clearSessionState: vi.fn(),
    };
    mockMeState = {
      user: {
        id: 'usr-3',
        email: 'admin@trce.demo',
        display_name: 'Siti Admin',
        role: 'admin',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      role: 'admin',
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderHeader('light');
    expect(html).toContain('Panel Admin');
    expect(html).toContain('href="/admin/drop-points"');
    expect(html).toContain('Siti Admin');
    expect(html).toContain('href="/admin/recycler"');
  });

  it('menyertakan zona pancingan hover, kolom cari paspor, logo tanpa teks samping, tanpa utilitas atas dan tanpa keranjang', () => {
    mockSessionState = { session: null, isLoading: false, clearSessionState: vi.fn() };
    mockMeState = { user: null, role: null, isLoading: false, isError: false, refetch: vi.fn() };

    const html = renderHeader('light');
    expect(html).toContain('data-testid="header-hover-trigger"');
    expect(html).toContain('data-header-visible="true"');
    expect(html).toContain('sticky top-0');
    expect(html).toContain('trce-glass-header');
    expect(html).toContain('role="search"');
    expect(html).toContain('Telusuri pakaian / TR-...');
    expect(html).toContain('/trce-logo-v2.png');
    expect(html).not.toContain('>TRCE</span>');
    expect(html).not.toContain('Contoh Paspor');
    expect(html).not.toContain('Panduan Juri');
    expect(html.toLowerCase()).not.toContain('keranjang');
    expect(html.toLowerCase()).not.toContain('shopping-cart');
  });

  it('mengarahkan query pencarian navbar ke halaman paspor TR atau filter /explore?q= dengan tepat', () => {
    expect(resolveNavbarSearchTarget('TR-2K9M4P7V')).toBe('/g/TR-2K9M4P7V');
    expect(resolveNavbarSearchTarget('2k9m4p7v')).toBe('/g/TR-2K9M4P7V');
    expect(resolveNavbarSearchTarget('cardigan')).toBe('/explore?q=cardigan');
    expect(resolveNavbarSearchTarget('kemeja katun')).toBe('/explore?q=kemeja%20katun');
    expect(resolveNavbarSearchTarget('   ')).toBe('/explore');
  });
});
