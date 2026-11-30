import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NAV_BY_ROLE } from '@/lib/roles';
import type { UserProfile } from '@/lib/use-me';
import { AccountMenu } from './account-menu';
import { AdminNavList } from './admin-nav-list';
import { AdminSidebar } from './admin-sidebar';
import { CollectorSidebar } from './collector-sidebar';
import { ConsumerSidebar } from './consumer-sidebar';
import { SidebarAccountFooter } from './sidebar-account-footer';
import { SidebarCollapseToggle } from './sidebar-collapse-toggle';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/wardrobe',
}));

const MOCK_ADMIN_USER: UserProfile = {
  id: '33333333-3333-3333-3333-333333333333',
  email: 'admin@trce.demo',
  display_name: 'Siti Admin Trce',
  city: 'Jakarta',
  role: 'admin',
  operator_drop_point_name: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

describe('Collapsible Sidebar & AccountMenu Compact Mode', () => {
  it('renders ConsumerSidebar expanded by default with minimize toggle and labels', () => {
    const html = renderToString(
      <ConsumerSidebar
        navItems={NAV_BY_ROLE.consumer}
        currentPath="/wardrobe"
        isCollector={true}
        isAdmin={false}
      />,
    );

    expect(html).toContain('data-collapsed="false"');
    expect(html).toContain('data-testid="sidebar-collapse-toggle"');
    expect(html).toContain('aria-label="Kecilkan sidebar"');
    expect(html).toContain('Lemari Sirkular');
    expect(html).toContain('Mode Petugas');
    expect(html).toContain('gn-sidebar');
    expect(html).not.toContain('Cari halaman...');
  });

  it('renders SidebarCollapseToggle correctly in expanded vs collapsed states', () => {
    const expandedHtml = renderToString(
      <SidebarCollapseToggle
        isCollapsed={false}
        onToggle={vi.fn()}
        controlsId="test-nav"
        variant="dark"
      />,
    );
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).toContain('aria-label="Kecilkan sidebar"');

    const collapsedHtml = renderToString(
      <SidebarCollapseToggle
        isCollapsed={true}
        onToggle={vi.fn()}
        controlsId="test-nav"
        variant="light"
      />,
    );
    expect(collapsedHtml).toContain('aria-expanded="false"');
    expect(collapsedHtml).toContain('aria-label="Perluas sidebar"');
  });

  it('renders AdminNavList as icon-only compact pills with accessible labels when collapsed', () => {
    const html = renderToString(
      <AdminNavList
        navItems={NAV_BY_ROLE.admin}
        currentPath="/admin/drop-points"
        isCollapsed={true}
        navId="admin-nav"
      />,
    );

    expect(html).toContain('id="admin-nav"');
    expect(html).toContain('h-11 w-11 justify-center p-0');
    expect(html).toContain('aria-label="Titik Kumpul"');
    expect(html).toContain('title="Titik Kumpul"');
  });

  it('renders AdminSidebar with light toggle and bottom AccountMenu', () => {
    const queryClient = new QueryClient();
    const html = renderToString(
      <QueryClientProvider client={queryClient}>
        <AdminSidebar
          navItems={NAV_BY_ROLE.admin}
          currentPath="/admin/drop-points"
          user={MOCK_ADMIN_USER}
        />
      </QueryClientProvider>,
    );

    expect(html).toContain('data-collapsed="false"');
    expect(html).toContain('Manajemen Sistem');
    expect(html).not.toContain('Buka Mode Konsumen');
    expect(html).not.toContain('Cari halaman...');
    expect(html).toContain('Siti Admin Trce');
    expect(html).toContain('>Keluar<');
    expect(html).not.toContain('aria-haspopup="true"');
  });

  it('renders AccountMenu in compact icon-only mode when used in mobile header', () => {
    const queryClient = new QueryClient();
    const html = renderToString(
      <QueryClientProvider client={queryClient}>
        <AccountMenu user={MOCK_ADMIN_USER} currentArea="admin" compact menuPlacement="top-start" />
      </QueryClientProvider>,
    );

    expect(html).toContain('h-11 w-11 justify-center p-0');
    expect(html).toContain('title="Siti Admin Trce"');
    expect(html).not.toContain('admin@trce.demo');
  });

  it('renders SidebarAccountFooter inline without dropdown in expanded and compact states', () => {
    const queryClient = new QueryClient();
    const expandedHtml = renderToString(
      <QueryClientProvider client={queryClient}>
        <SidebarAccountFooter user={MOCK_ADMIN_USER} compact={false} triggerId="acc-desktop" />
      </QueryClientProvider>,
    );
    expect(expandedHtml).toContain('Siti Admin Trce');
    expect(expandedHtml).toContain('admin@trce.demo');
    expect(expandedHtml).toContain('href="/wardrobe/profile"');
    expect(expandedHtml).toContain('>Keluar<');
    expect(expandedHtml).not.toContain('aria-haspopup');

    const compactHtml = renderToString(
      <QueryClientProvider client={queryClient}>
        <SidebarAccountFooter
          user={MOCK_ADMIN_USER}
          profileHref="/admin/profile"
          compact={true}
          triggerId="acc-desktop"
        />
      </QueryClientProvider>,
    );
    expect(compactHtml).toContain('href="/admin/profile"');
    expect(compactHtml).toContain('aria-label="Keluar"');
    expect(compactHtml).not.toContain('admin@trce.demo');
  });

  it('renders CollectorSidebar expanded with drop point context and no consumer switch', () => {
    const html = renderToString(
      <CollectorSidebar
        navItems={NAV_BY_ROLE.collector}
        currentPath="/collector"
        dropPointName="Bank Sampah Berkah"
        isAdmin={false}
      />,
    );

    expect(html).toContain('data-collapsed="false"');
    expect(html).toContain('Navigasi mode petugas');
    expect(html).toContain('Mode Petugas');
    expect(html).toContain('Bank Sampah Berkah');
    expect(html).toContain('Terima Pakaian');
    expect(html).not.toContain('Buka Mode Konsumen');
    expect(html).not.toContain('Mode Admin');
    expect(html).not.toContain('Cari halaman...');
  });
});
