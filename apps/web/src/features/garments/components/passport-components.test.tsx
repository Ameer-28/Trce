import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PassportGallery } from './passport-gallery';
import { PassportActions } from './passport-actions';
import { PassportAccordion } from './passport-accordion';
import { GarmentCard } from './garment-card';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/wardrobe/g/TR-Z6FC2T8B',
}));

vi.mock('@/lib/use-me', () => ({
  useMe: () => ({ user: null, role: null, isLoading: false }),
}));

describe('PUMA PDP Passport Components (SSR)', () => {
  it('renders gallery thumbnails and studio photograph without label photo when absent', () => {
    const html = renderToString(
      React.createElement(PassportGallery, {
        publicCode: 'TR-Z6FC2T8B',
        garmentName: 'Rok Motif Bunga Vintage',
        categoryLabel: 'Bawahan',
        mainPhotoUrl: '/garments/rok-bunga-vintage.jpg',
        labelPhotoUrl: null,
      }),
    );

    expect(html).toContain('Tampilkan Foto Pakaian');
    expect(html).toContain('Tampilkan QR Paspor');
    expect(html).not.toContain('Tampilkan Label Serat');
    expect(html).toContain('1 / 2');
  });

  it('includes label photo slide when labelPhotoUrl is provided', () => {
    const html = renderToString(
      React.createElement(PassportGallery, {
        publicCode: 'TR-2K9M4P7V',
        garmentName: 'Kaus Katun Combed',
        categoryLabel: 'Atasan',
        mainPhotoUrl: '/garments/kaus-katun-hitam.jpg',
        labelPhotoUrl: 'https://example.com/label.jpg',
      }),
    );

    expect(html).toContain('Tampilkan Label Serat');
    expect(html).toContain('1 / 3');
  });

  it('renders swatch color, size specs, and contextual actions cleanly', () => {
    const html = renderToString(
      React.createElement(PassportActions, {
        publicCode: 'TR-Z6FC2T8B',
        garmentName: 'Rok Motif Bunga Vintage',
        color: 'Cokelat Bunga Merah',
        size: 'M',
        categoryLabel: 'Bawahan',
        conditionLabel: 'Layak Pakai',
        statusLabel: 'Dipasang Tukar/Donasi',
        activeListing: {
          id: 'lst-1',
          type: 'swap',
          city: 'Jakarta',
          description: 'Ingin tukar dengan jaket denim ukuran L.',
          status: 'open',
        },
      }),
    );

    expect(html).toContain('Cokelat Bunga Merah');
    expect(html).toContain('Ajukan Permintaan');
    expect(html).toContain('Ingin tukar dengan jaket denim ukuran L.');
    expect(html).not.toContain('Lihat di Bursa Tukar');
    expect(html).not.toContain('>Titik Kumpul<');
    expect(html).toContain('Salin Tautan');
    expect(html).toContain('#5c4033');
  });

  it('renders expanded accordion details with composition percentages and anonymized timeline', () => {
    const html = renderToString(
      React.createElement(PassportAccordion, {
        note: 'Koleksi terverifikasi.',
        routeTitle: 'Pakai Ulang (Tukar / Donasi)',
        routeDescription: 'Pakaian masih layak pakai.',
        confidenceTitle: 'Tinggi',
        fiberTitle: 'Serat Selulosa Murni',
        fiberDescription: 'Komposisi katun murni.',
        compositionSourceLabel: 'Label Pakaian',
        fibers: [{ fiber_type: 'cotton', percentage: 100 }],
        timeline: [
          {
            id: 1,
            event_type: 'created',
            actor_label: 'Pemilik Pertama',
            created_at: '2026-11-14T13:32:03Z',
          },
        ],
      }),
    );

    expect(html).toContain('100%');
    expect(html).toContain('Katun');
    expect(html).toContain('Pemilik Pertama');
    expect(html).toContain('aria-expanded="true"');
  });

  it('renders GarmentCard with direct passport link, Edit button, and Akhiri Masa Pakai CTA', () => {
    const html = renderToString(
      React.createElement(GarmentCard, {
        garment: {
          id: 'grm-123',
          public_code: 'TR-ZDMSXSB2',
          name: 'SNSB Hoodie Zipper',
          category: 'outerwear',
          condition: 'wearable',
          fiber_class: 'cellulose_pure',
          status: 'listed',
          verified_at: null,
          photo_url: null,
        },
        onOpenQr: vi.fn(),
        onEdit: vi.fn(),
        onOpenListing: vi.fn(),
      }),
    );

    expect(html).toContain('href="/wardrobe/g/TR-ZDMSXSB2"');
    expect(html).toContain('href="/wardrobe/grm-123/end-of-life"');
    expect(html).toContain('Akhiri Masa Pakai');
    expect(html).toContain('Edit');
    expect(html).not.toContain('>Detail<');
  });
});
