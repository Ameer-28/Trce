import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  describeRouteTarget,
  getBreadcrumbs,
  getPreviousVisitedRoute,
  NAV_STACK_STORAGE_KEY,
  recordVisitedRoute,
  sanitizeInternalPath,
} from './breadcrumbs';

describe('Breadcrumb & Route History Utilities', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        location: { origin: 'http://localhost:3000' },
        sessionStorage: {
          getItem: (key: string) => store.get(key) ?? null,
          setItem: (key: string, val: string) => store.set(key, val),
          removeItem: (key: string) => store.delete(key),
          clear: () => store.clear(),
        },
        dispatchEvent: () => true,
      },
    });
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { referrer: '' },
    });
    Object.defineProperty(globalThis, 'CustomEvent', {
      configurable: true,
      value: class CustomEventPolyfill {
        type: string;
        constructor(type: string) {
          this.type = type;
        }
      },
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'document');
  });

  it('menolak URL eksternal atau protokol relatif (open-redirect guard)', () => {
    expect(sanitizeInternalPath('//evil.com')).toBeNull();
    expect(sanitizeInternalPath('https://evil.com/explore')).toBeNull();
    expect(sanitizeInternalPath('javascript:alert(1)')).toBeNull();
    expect(sanitizeInternalPath('/explore?category=top')).toBe('/explore?category=top');
  });

  it('mencatat riwayat rute, mempertahankan filter query, dan mencegah loop A <-> B saat kembali', () => {
    recordVisitedRoute('/');
    recordVisitedRoute('/explore');
    recordVisitedRoute('/explore', '?category=bottom');
    recordVisitedRoute('/g/TR-Z6FC2T8B');

    // Dari paspor harus kembali ke /explore dengan filter yang terakhir dipakai
    expect(getPreviousVisitedRoute('/g/TR-Z6FC2T8B')).toBe('/explore?category=bottom');

    // Bahkan sebelum tracker mem-pop stack pada frame pertama kembali ke /explore, hasil tidak berputar ke paspor
    expect(getPreviousVisitedRoute('/explore')).toBe('/');

    // Setelah pengguna menekan Kembali ke /explore, stack tidak berputar balik ke /g/TR-Z6FC2T8B
    recordVisitedRoute('/explore', '?category=bottom');
    expect(getPreviousVisitedRoute('/explore')).toBe('/');

    const saved = window.sessionStorage.getItem(NAV_STACK_STORAGE_KEY);
    expect(saved).toBe(JSON.stringify(['/', '/explore?category=bottom']));
  });

  it('memprioritaskan parameter ?from= yang valid untuk kasus buka di tab baru', () => {
    expect(getPreviousVisitedRoute('/g/TR-Z6FC2T8B', '/explore?type=swap')).toBe(
      '/explore?type=swap',
    );
    expect(getPreviousVisitedRoute('/g/TR-Z6FC2T8B', 'https://evil.com')).toBeNull();
  });

  it('membangun segmen breadcrumb Beranda / ... sesuai lokasi dan kategori aktif', () => {
    expect(getBreadcrumbs('/explore')).toEqual([
      { label: 'Beranda', href: '/' },
      { label: 'Tukar & Donasi' },
    ]);

    expect(getBreadcrumbs('/explore', { searchParamsString: '?category=top' })).toEqual([
      { label: 'Beranda', href: '/' },
      { label: 'Tukar & Donasi', href: '/explore' },
      { label: 'Atasan' },
    ]);

    expect(
      getBreadcrumbs('/g/TR-Z6FC2T8B', {
        previousHref: '/explore?category=bottom',
        categoryLabel: 'Bawahan',
        categorySlug: 'bottom',
      }),
    ).toEqual([
      { label: 'Beranda', href: '/' },
      { label: 'Tukar & Donasi', href: '/explore?category=bottom' },
      { label: 'Bawahan', href: '/explore?category=bottom' },
      { label: 'TR-Z6FC2T8B' },
    ]);

    expect(getBreadcrumbs('/drop-points')).toEqual([
      { label: 'Beranda', href: '/' },
      { label: 'Titik Kumpul' },
    ]);

    expect(getBreadcrumbs('/wardrobe/requests')).toEqual([
      { label: 'Lemari Pakaian', href: '/wardrobe' },
      { label: 'Permintaan Pertukaran' },
    ]);

    expect(getBreadcrumbs('/wardrobe/explore', { searchParamsString: '?category=top' })).toEqual([
      { label: 'Lemari Pakaian', href: '/wardrobe' },
      { label: 'Tukar & Donasi', href: '/wardrobe/explore' },
      { label: 'Atasan' },
    ]);

    expect(getBreadcrumbs('/collector/recycler')).toEqual([
      { label: 'Panel Petugas', href: '/collector' },
      { label: 'Mitra Recycler' },
    ]);

    expect(describeRouteTarget('/explore?q=denim')).toBe('Tukar & Donasi');
  });
});
