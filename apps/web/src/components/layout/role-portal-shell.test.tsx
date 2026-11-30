import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import type { UserRole } from '@trce/shared';
import type { UserProfile } from '@/lib/use-me';
import { RolePortalShell } from './role-portal-shell';

let mockPathname = '/explore';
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
  usePathname: () => mockPathname,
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

function renderWithQuery(children: React.ReactNode) {
  const queryClient = new QueryClient();
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <RolePortalShell>{children}</RolePortalShell>
    </QueryClientProvider>,
  );
}

describe('RolePortalShell & Role Navbar Persistence', () => {
  beforeEach(() => {
    mockPathname = '/explore';
    mockSessionState = { session: null, isLoading: false, clearSessionState: vi.fn() };
    mockMeState = { user: null, role: null, isLoading: false, isError: false, refetch: vi.fn() };
  });

  it('merender SiteHeader publik saat pengunjung tamu belum login', () => {
    const html = renderWithQuery(<div>Konten Jelajah</div>);
    expect(html).toContain('href="/login"');
    expect(html).toContain('Mitra Merek');
    expect(html).toContain('Konten Jelajah');
  });

  it('mempertahankan ConsumerShell (bukan navbar landing page) saat consumer membuka rute bersama', () => {
    mockMeState = {
      user: {
        id: 'usr-c1',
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

    const html = renderWithQuery(<div>Konten Jelajah</div>);
    expect(html).toContain('Navigasi utama konsumen');
    expect(html).toContain('href="/wardrobe/explore"');
    expect(html).toContain('href="/wardrobe/drop-points"');
    expect(html).toContain('href="/wardrobe"');
    expect(html).not.toContain('Mitra Merek');
    expect(html).not.toContain('href="/login"');
  });

  it('mempertahankan CollectorShell saat collector membuka rute bersama', () => {
    mockPathname = '/recycler';
    mockMeState = {
      user: {
        id: 'usr-col1',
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

    const html = renderWithQuery(<div>Konten Recycler</div>);
    expect(html).toContain('Navigasi mode petugas');
    expect(html).toContain('href="/collector"');
    expect(html).toContain('href="/collector/batches"');
    expect(html).toContain('href="/collector/recycler"');
    expect(html).not.toContain('Buka Mode Konsumen');
    expect(html).not.toContain('Navigasi utama konsumen');
    expect(html).not.toContain('Navigasi Utama');
  });

  it('mempertahankan AdminShell saat admin membuka rute bersama', () => {
    mockPathname = '/brands';
    mockMeState = {
      user: {
        id: 'usr-adm1',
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

    const html = renderWithQuery(<div>Konten Admin</div>);
    expect(html).toContain('Navigasi admin platform');
    expect(html).toContain('href="/admin/drop-points"');
    expect(html).toContain('href="/admin/users"');
    expect(html).toContain('href="/admin/brands"');
    expect(html).not.toContain('Navigasi Utama');
  });
});
