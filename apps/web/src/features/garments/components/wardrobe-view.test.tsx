import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import type { useMe } from '@/lib/use-me';
import { CircularityDashboardCard } from './circularity-dashboard-card';
import { WardrobeView } from './wardrobe-view';

function renderWardrobeView(): string {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(WardrobeView),
    ),
  );
}

let mockMeState: ReturnType<typeof useMe> = {
  user: null,
  role: null,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/wardrobe',
}));

vi.mock('@/lib/use-me', () => ({
  useMe: () => mockMeState,
  MOCK_USERS: {},
  getActiveMockRole: () => null,
}));

vi.mock('@/lib/api-client', () => ({
  apiClient: vi.fn(),
}));

describe('WardrobeView role-based feature visibility', () => {
  it('menyembunyikan tombol Collector untuk peran consumer', () => {
    mockMeState = {
      user: {
        id: 'usr-1',
        email: 'rina@trce.demo',
        display_name: 'Rina',
        role: 'consumer',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      role: 'consumer',
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderWardrobeView();
    expect(html).toContain('href="/wardrobe/listings"');
    expect(html).toContain('href="/wardrobe/drop-points"');
    expect(html).toContain('href="/wardrobe/requests"');
    expect(html).toContain('data-testid="mobile-wardrobe-filter-actions"');
    expect(html).not.toContain('href="/collector"');
  });

  it('menampilkan tombol Collector untuk peran collector', () => {
    mockMeState = {
      user: {
        id: 'usr-2',
        email: 'collector@trce.demo',
        display_name: 'Pak Dedi',
        role: 'collector',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      role: 'collector',
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderWardrobeView();
    expect(html).toContain('href="/collector"');
  });

  it('tidak menampilkan tombol Collector untuk peran admin (tanpa akses lintas peran)', () => {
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

    const html = renderWardrobeView();
    expect(html).not.toContain('href="/collector"');
  });
});

describe('CircularityDashboardCard collapsible default', () => {
  it('merender header poin dalam keadaan ringkas (minimized) secara bawaan saat data tersedia', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(['my-circularity'], {
      points: 1250,
      level: {
        tier: 2,
        title: 'Penggerak',
        current_points: 1250,
        next_tier_points: 2000,
        progress_percent: 62,
      },
      badges: [
        {
          id: 'first_garment',
          title: 'Pencatat Pertama',
          criteria: 'Minimal 1 pakaian terdaftar',
          description: 'Langkah awal lemari sirkular.',
          unlocked: true,
        },
      ],
      summary: {
        total_garments: 5,
        label_verified_garments: 3,
        pure_fiber_garments: 2,
        shared_garments: 1,
        recycled_garments: 1,
      },
    });

    const html = renderToStaticMarkup(
      React.createElement(
        QueryClientProvider,
        { client: queryClient },
        React.createElement(CircularityDashboardCard),
      ),
    );

    expect(html).toContain('1250');
    expect(html).toContain('Poin Sirkularitas');
    expect(html).toContain('data-testid="circularity-toggle-btn"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('Koleksi Lencana Sirkularitas');
  });
});
