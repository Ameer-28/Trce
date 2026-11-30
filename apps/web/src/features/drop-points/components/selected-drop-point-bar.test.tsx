import React from 'react';
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import type { DropPointItem } from '@trce/shared';
import { SelectedDropPointBar, buildOpenStreetMapUrl } from './selected-drop-point-bar';

const SAMPLE_POINT: DropPointItem = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Bank Sampah Induk Berkah Hijau',
  type: 'bank_sampah',
  address: 'Jl. Kemang Timur No. 12',
  city: 'Jakarta Selatan',
  latitude: -6.2695,
  longitude: 106.8205,
  accepted_routes: ['recycle_cellulose', 'recycle_synthetic'],
  opening_hours: 'Senin–Sabtu 08:00–16:00',
  contact: '0812-0000-1234',
  is_active: true,
  is_verified: true,
  distance_km: 1.4,
};

describe('SelectedDropPointBar & buildOpenStreetMapUrl', () => {
  it('membangun tautan OpenStreetMap dengan atau tanpa lokasi pengguna (tanpa Google Maps)', () => {
    const pinUrl = buildOpenStreetMapUrl(SAMPLE_POINT, null);
    expect(pinUrl).toContain('https://www.openstreetmap.org/?mlat=-6.2695&mlon=106.8205');
    expect(pinUrl).not.toContain('google');

    const routeUrl = buildOpenStreetMapUrl(SAMPLE_POINT, {
      latitude: -6.2,
      longitude: 106.8,
    });
    expect(routeUrl).toContain(
      'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=-6.2%2C106.8%3B-6.2695%2C106.8205',
    );
  });

  it('merender bar ringkasan titik kumpul terpilih beserta CTA Setor Pakaian dan Buka Arah Peta', () => {
    const queryClient = new QueryClient();
    const html = renderToString(
      <QueryClientProvider client={queryClient}>
        <SelectedDropPointBar point={SAMPLE_POINT} onClear={() => undefined} />
      </QueryClientProvider>,
    ).replaceAll('&amp;', '&');

    expect(html).toContain('Titik Kumpul Terpilih');
    expect(html).toContain('Bank Sampah Induk Berkah Hijau');
    expect(html).toContain('Setor Pakaian ke Titik Ini');
    expect(html).toContain('href="/login?next=%2Fwardrobe"');
    expect(html).toContain('Buka Arah Peta');
    expect(html).toContain('https://www.openstreetmap.org/?mlat=-6.2695&mlon=106.8205');
    expect(html).toContain('Tutup');
  });
});
