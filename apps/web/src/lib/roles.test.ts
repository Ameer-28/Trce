import { describe, expect, it } from 'vitest';
import {
  canAccess,
  canSwitchToAdmin,
  canSwitchToCollector,
  getAreaFromPath,
  getPublicNavItems,
  getRolePortalLabel,
  getSafeRedirect,
  isPathAllowed,
  isSafeInternalPath,
  NAV_BY_ROLE,
  resolveRoleScopedHref,
  ROLE_HOME,
} from './roles';

describe('roles.ts — Sistem Otorisasi & Navigasi Peran (F-075)', () => {
  describe('ROLE_HOME', () => {
    it('mengembalikan beranda yang tepat per peran', () => {
      expect(ROLE_HOME.consumer).toBe('/wardrobe');
      expect(ROLE_HOME.collector).toBe('/collector');
      expect(ROLE_HOME.admin).toBe('/admin/drop-points');
    });
  });

  describe('NAV_BY_ROLE', () => {
    it('memiliki navigasi khusus peran dengan rute terpisah dari landing page', () => {
      expect(NAV_BY_ROLE.consumer.map((n) => n.label)).toEqual([
        'Lemari',
        'Listing Saya',
        'Permintaan',
        'Jelajah',
        'Titik Kumpul',
      ]);
      expect(NAV_BY_ROLE.consumer.find((n) => n.label === 'Jelajah')?.href).toBe(
        '/wardrobe/explore',
      );
      expect(NAV_BY_ROLE.consumer.find((n) => n.label === 'Titik Kumpul')?.href).toBe(
        '/wardrobe/drop-points',
      );

      const collectorLabels = NAV_BY_ROLE.collector.map((n) => n.label);
      expect(collectorLabels).toEqual([
        'Terima Pakaian',
        'Batch',
        'Portal Recycler',
        'Titik Kumpul',
      ]);
      // Menu konsumen TIDAK boleh muncul di navigasi utama collector
      expect(collectorLabels).not.toContain('Lemari');

      const adminLabels = NAV_BY_ROLE.admin.map((n) => n.label);
      expect(adminLabels).toEqual([
        'Titik Kumpul',
        'Pengguna & Peran',
        'Portal Recycler',
        'Mitra Merek',
        'Jelajah',
      ]);
    });

    it('memetakan tautan bersama ke rute spesifik peran via resolveRoleScopedHref', () => {
      expect(resolveRoleScopedHref({ pathname: '/wardrobe/explore' }, 'garment', 'TR-1234')).toBe(
        '/wardrobe/g/TR-1234',
      );
      expect(resolveRoleScopedHref({ pathname: '/wardrobe/g/TR-1234' }, 'explore')).toBe(
        '/wardrobe/explore',
      );
      expect(resolveRoleScopedHref({ pathname: '/collector/batches/b1' }, 'manifest', 'b1')).toBe(
        '/collector/recycler/manifests/b1',
      );
      expect(resolveRoleScopedHref({ pathname: '/admin/brands' }, 'explore')).toBe(
        '/admin/explore',
      );
      expect(resolveRoleScopedHref({ pathname: '/explore' }, 'garment', 'TR-9999')).toBe(
        '/g/TR-9999',
      );
    });
  });

  describe('canAccess & Akses Silang', () => {
    it('menolak akses jika role null atau undefined', () => {
      expect(canAccess(null, 'consumer')).toBe(false);
      expect(canAccess(undefined, 'collector')).toBe(false);
      expect(canAccess(null, 'admin')).toBe(false);
    });

    it('mengizinkan consumer hanya di area consumer', () => {
      expect(canAccess('consumer', 'consumer')).toBe(true);
      expect(canAccess('consumer', 'collector')).toBe(false);
      expect(canAccess('consumer', 'admin')).toBe(false);
    });

    it('hanya mengizinkan collector di area collector (tanpa Mode Konsumen)', () => {
      expect(canAccess('collector', 'consumer')).toBe(false);
      expect(canAccess('collector', 'collector')).toBe(true);
      expect(canAccess('collector', 'admin')).toBe(false);
    });

    it('hanya mengizinkan admin di area admin (tanpa akses lintas peran)', () => {
      expect(canAccess('admin', 'consumer')).toBe(false);
      expect(canAccess('admin', 'collector')).toBe(false);
      expect(canAccess('admin', 'admin')).toBe(true);
    });
  });

  describe('getAreaFromPath & isSafeInternalPath', () => {
    it('mendeteksi area rute dengan benar', () => {
      expect(getAreaFromPath('/wardrobe')).toBe('consumer');
      expect(getAreaFromPath('/wardrobe/new')).toBe('consumer');
      expect(getAreaFromPath('/collector')).toBe('collector');
      expect(getAreaFromPath('/collector/batches/123')).toBe('collector');
      expect(getAreaFromPath('/admin')).toBe('admin');
      expect(getAreaFromPath('/admin/drop-points')).toBe('admin');
      expect(getAreaFromPath('/explore')).toBe('public');
      expect(getAreaFromPath('/drop-points')).toBe('public');
    });

    it('memvalidasi path internal yang aman', () => {
      expect(isSafeInternalPath('/wardrobe')).toBe(true);
      expect(isSafeInternalPath('/collector/batches')).toBe(true);
      expect(isSafeInternalPath('//evil.com')).toBe(false);
      expect(isSafeInternalPath('https://evil.com')).toBe(false);
      expect(isSafeInternalPath('/\\evil.com')).toBe(false);
      expect(isSafeInternalPath('')).toBe(false);
      expect(isSafeInternalPath(null)).toBe(false);
    });
  });

  describe('isPathAllowed & getSafeRedirect', () => {
    it('mengizinkan rute publik untuk semua peran yang valid', () => {
      expect(isPathAllowed('consumer', '/explore')).toBe(true);
      expect(isPathAllowed('collector', '/drop-points')).toBe(true);
      expect(isPathAllowed('admin', '/explore')).toBe(true);
    });

    it('menolak rute di luar wewenang peran', () => {
      expect(isPathAllowed('consumer', '/collector')).toBe(false);
      expect(isPathAllowed('consumer', '/admin/drop-points')).toBe(false);
      expect(isPathAllowed('collector', '/admin/users')).toBe(false);
      expect(isPathAllowed('collector', '/wardrobe')).toBe(false);
      expect(getSafeRedirect('collector', '/wardrobe')).toBe('/collector');
    });

    it('getSafeRedirect mengarahkan ke target jika aman dan diizinkan', () => {
      expect(getSafeRedirect('consumer', '/explore')).toBe('/explore');
      expect(getSafeRedirect('collector', '/collector/batches')).toBe('/collector/batches');
      expect(getSafeRedirect('admin', '/admin/users')).toBe('/admin/users');
    });

    it('getSafeRedirect jatuh kembali ke ROLE_HOME jika target eksternal atau tidak diizinkan', () => {
      // Target eksternal
      expect(getSafeRedirect('consumer', 'https://phishing.com')).toBe('/wardrobe');
      expect(getSafeRedirect('collector', '//malicious.site')).toBe('/collector');

      // Target terlarang untuk peran tersebut
      expect(getSafeRedirect('consumer', '/admin/drop-points')).toBe('/wardrobe');
      expect(getSafeRedirect('collector', '/admin/users')).toBe('/collector');

      // Target kosong
      expect(getSafeRedirect('admin', null)).toBe('/admin/drop-points');
      expect(getSafeRedirect('consumer', '')).toBe('/wardrobe');
    });
  });

  describe('canSwitchToCollector & canSwitchToAdmin', () => {
    it('memvalidasi hak akses switch mode', () => {
      expect(canSwitchToCollector('consumer')).toBe(false);
      expect(canSwitchToCollector('collector')).toBe(true);
      expect(canSwitchToCollector('admin')).toBe(false);

      expect(canSwitchToAdmin('consumer')).toBe(false);
      expect(canSwitchToAdmin('collector')).toBe(false);
      expect(canSwitchToAdmin('admin')).toBe(true);
    });
  });

  describe('getPublicNavItems & getRolePortalLabel', () => {
    it('menyembunyikan tautan /recycler untuk tamu dan consumer, dan menampilkannya untuk collector/admin', () => {
      expect(getPublicNavItems(null).map((i) => i.href)).not.toContain('/recycler');
      expect(getPublicNavItems('consumer').map((i) => i.href)).not.toContain('/recycler');
      expect(getPublicNavItems('collector').map((i) => i.href)).toContain('/recycler');
      expect(getPublicNavItems('admin').map((i) => i.href)).toContain('/admin/recycler');
    });

    it('mengembalikan label CTA portal yang sesuai untuk setiap peran', () => {
      expect(getRolePortalLabel('consumer')).toBe('Buka Lemari');
      expect(getRolePortalLabel('collector')).toBe('Panel Petugas');
      expect(getRolePortalLabel('admin')).toBe('Panel Admin');
    });
  });
});
