import { describe, expect, it } from 'vitest';
import { GARMENT_CATEGORIES } from '@trce/shared';
import { resolveColorSwatch, resolveGarmentPhoto } from './garment-photos';

describe('resolveGarmentPhoto', () => {
  it('prefers uploaded signed photo URL when provided and ignores blank values', () => {
    const uploadedUrl =
      'https://example.supabase.co/storage/v1/object/sign/garment-photos/item.jpg?token=abc';
    expect(resolveGarmentPhoto('TR-Z6FC2T8B', 'bottom', uploadedUrl)).toBe(uploadedUrl);
    expect(resolveGarmentPhoto('tr-4p7w2m8k', 'top', '   ')).toBe(
      '/garments/kemeja-safari-sage.jpg',
    );
    expect(resolveGarmentPhoto('TR-5Q6Y3N7J', 'top', null)).toBe(
      '/garments/blus-viskosa-tropis.jpg',
    );
  });

  it('resolves showcase and catalog codes to dedicated studio photos', () => {
    expect(resolveGarmentPhoto('TR-2K9M4P7V', 'top')).toBe('/garments/kaus-katun-hitam.jpg');
    expect(resolveGarmentPhoto('TR-Z6FC2T8B', 'bottom')).toBe('/garments/rok-bunga-vintage.jpg');
    expect(resolveGarmentPhoto('TR-M74Q9F1Q', 'other')).toBe('/garments/syal-wol-olive.jpg');
    expect(resolveGarmentPhoto('TR-Q47T3J7M', 'bottom')).toBe('/garments/celana-denim-indigo.jpg');
    expect(resolveGarmentPhoto('TR-C36F1X9Z', 'top')).toBe('/garments/jersey-running-merah.jpg');
    expect(resolveGarmentPhoto('TR-X4DA9R1D', 'top')).toBe('/garments/kemeja-oxford-abu.jpg');
  });

  it('covers every garment category as fallback', () => {
    for (const category of GARMENT_CATEGORIES) {
      expect(resolveGarmentPhoto('TR-OTHER99', category)).toMatch(/^\/garments\/.+\.jpg$/);
    }
  });
});

describe('resolveColorSwatch', () => {
  it('maps Indonesian and English color names accurately', () => {
    expect(resolveColorSwatch('Cokelat Bunga Merah').hex).toBe('#5c4033');
    expect(resolveColorSwatch('Olive Green').hex).toBe('#556b2f');
    expect(resolveColorSwatch('Putih Bersih')).toEqual({ hex: '#f5f5f4', isLight: true });
  });

  it('falls back to neutral stone hex when color is unknown or null', () => {
    expect(resolveColorSwatch(null)).toEqual({ hex: '#57534e', isLight: false });
  });
});
