import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AccessDeniedView, RoleGuard, RoleGuardSkeleton } from './role-guard';
import * as useMeModule from '@/lib/use-me';

vi.mock('next/navigation', () => ({
  usePathname: () => '/collector',
}));

describe('RoleGuard & S-21 Access Denied (T-075 / D17)', () => {
  it('RoleGuardSkeleton merender indikator loading dan accessible status', () => {
    const html = renderToString(<RoleGuardSkeleton />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Memeriksa hak akses');
  });

  it('AccessDeniedView merender pesan penolakan dan peran pengguna saat ini', () => {
    const html = renderToString(<AccessDeniedView allowedArea="admin" currentRole="consumer" />);
    expect(html).toContain('Anda Tidak Punya Akses');
    expect(html).toContain('Administrator');
    expect(html).toContain('Konsumen');
    expect(html).toContain('Ke Beranda Konsumen');
    expect(html).toContain('/wardrobe');
    expect(html).toContain('Keluar');
    expect(html).not.toContain('Ganti Akun');
  });

  it('AccessDeniedView untuk collector yang mengakses admin menyediakan tombol kembali ke beranda', () => {
    const html = renderToString(<AccessDeniedView allowedArea="admin" currentRole="collector" />);
    expect(html).toContain('Anda Tidak Punya Akses');
    expect(html).toContain('Petugas');
    expect(html).toContain('Ke Beranda Petugas Titik Kumpul');
    expect(html).toContain('/collector');
  });

  it('Tamu yang membuka area collector/recycler tidak melihat data anak (Autentikasi Diperlukan)', () => {
    vi.spyOn(useMeModule, 'useMe').mockReturnValue({
      user: null,
      role: null,
      isLoading: false,
      isError: false,
      refetch: vi.fn() as unknown as ReturnType<typeof useMeModule.useMe>['refetch'],
    });

    const html = renderToString(
      <RoleGuard allowedArea="collector">
        <div data-testid="secret-recycler-data">Data Rahasia Recycler</div>
      </RoleGuard>,
    );

    expect(html).toContain('Autentikasi Diperlukan');
    expect(html).toContain('/login?next=');
    expect(html).not.toContain('Data Rahasia Recycler');
  });

  it('Consumer yang membuka area collector/recycler melihat halaman akses ditolak (bukan data anak)', () => {
    vi.spyOn(useMeModule, 'useMe').mockReturnValue({
      user: useMeModule.MOCK_USERS.consumer,
      role: 'consumer',
      isLoading: false,
      isError: false,
      refetch: vi.fn() as unknown as ReturnType<typeof useMeModule.useMe>['refetch'],
    });

    const html = renderToString(
      <RoleGuard allowedArea="collector">
        <div data-testid="secret-collector-data">Data Rahasia Collector</div>
      </RoleGuard>,
    );

    expect(html).toContain('Anda Tidak Punya Akses');
    expect(html).toContain('Ke Beranda Konsumen');
    expect(html).not.toContain('Data Rahasia Collector');
  });

  it('Consumer yang membuka area admin melihat halaman akses ditolak (bukan data anak)', () => {
    vi.spyOn(useMeModule, 'useMe').mockReturnValue({
      user: useMeModule.MOCK_USERS.consumer,
      role: 'consumer',
      isLoading: false,
      isError: false,
      refetch: vi.fn() as unknown as ReturnType<typeof useMeModule.useMe>['refetch'],
    });

    const html = renderToString(
      <RoleGuard allowedArea="admin">
        <div data-testid="secret-admin-data">Data Rahasia Admin</div>
      </RoleGuard>,
    );

    expect(html).toContain('Anda Tidak Punya Akses');
    expect(html).toContain('Ke Beranda Konsumen');
    expect(html).not.toContain('Data Rahasia Admin');
  });

  it('Collector yang membuka area collector berhasil melihat konten anak', () => {
    vi.spyOn(useMeModule, 'useMe').mockReturnValue({
      user: useMeModule.MOCK_USERS.collector,
      role: 'collector',
      isLoading: false,
      isError: false,
      refetch: vi.fn() as unknown as ReturnType<typeof useMeModule.useMe>['refetch'],
    });

    const html = renderToString(
      <RoleGuard allowedArea="collector">
        <div data-testid="secret-collector-data">Konten Sah Petugas Titik Kumpul</div>
      </RoleGuard>,
    );

    expect(html).not.toContain('Anda Tidak Punya Akses');
    expect(html).toContain('Konten Sah Petugas Titik Kumpul');
  });
});
