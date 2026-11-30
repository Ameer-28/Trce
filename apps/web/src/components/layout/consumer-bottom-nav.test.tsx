import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildNotchedBarPath, ConsumerBottomNav } from './consumer-bottom-nav';

describe('ConsumerBottomNav', () => {
  it('merender 5 tombol navigasi berurutan dari kiri ke kanan (Lemari, Permintaan, +, Jelajah, Profil & Keamanan)', () => {
    const html = renderToStaticMarkup(<ConsumerBottomNav currentPath="/wardrobe" />);

    expect(html).toContain('aria-label="Navigasi bawah konsumen"');

    const expectedOrder = [
      'aria-label="Lemari"',
      'aria-label="Permintaan"',
      'aria-label="Buat Kartu Pakaian"',
      'aria-label="Jelajah"',
      'aria-label="Profil &amp; Keamanan"',
    ];

    let lastIndex = -1;
    for (const marker of expectedOrder) {
      const idx = html.indexOf(marker);
      expect(idx).toBeGreaterThan(lastIndex);
      lastIndex = idx;
    }

    expect(html).toContain('href="/wardrobe"');
    expect(html).toContain('href="/wardrobe/requests"');
    expect(html).toContain('href="/wardrobe/new"');
    expect(html).toContain('href="/wardrobe/explore"');
    expect(html).toContain('href="/wardrobe/profile"');
  });

  it('menandai tombol aktif termasuk tombol tengah (+) saat berada di /wardrobe/new', () => {
    const newHtml = renderToStaticMarkup(<ConsumerBottomNav currentPath="/wardrobe/new" />);
    expect(newHtml).toContain('href="/wardrobe/new"');
    expect(newHtml).toContain('aria-current="page"');

    const profileHtml = renderToStaticMarkup(<ConsumerBottomNav currentPath="/wardrobe/profile" />);
    expect(profileHtml).toContain('aria-label="Profil &amp; Keamanan"');
    expect(profileHtml).toContain('aria-current="page"');
  });

  it('membangun SVG path lekukan tengah yang simetris berdasarkan lebar bar', () => {
    const path = buildNotchedBarPath(380, 64);
    expect(path).toContain('L 144 0');
    expect(path).toContain('190 36');
    expect(path).toContain('236 0');
    expect(path).toContain('Z');
  });
});
