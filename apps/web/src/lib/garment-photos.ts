import type { GarmentCategory } from '@trce/shared';

const SEEDED_GARMENT_PHOTOS: Record<string, string> = {
  'TR-Z6FC2T8B': '/garments/rok-bunga-vintage.jpg',
  'TR-M74Q9F1Q': '/garments/syal-wol-olive.jpg',
  'TR-Q47T3J7M': '/garments/celana-denim-indigo.jpg',
  'TR-C36F1X9Z': '/garments/jersey-running-merah.jpg',
  'TR-4P7W2M8K': '/garments/kemeja-safari-sage.jpg',
  'TR-5Q6Y3N7J': '/garments/blus-viskosa-tropis.jpg',
  'TR-2K9M4P7V': '/garments/kaus-katun-hitam.jpg',
  'TR-B27E9W1A': '/garments/jaket-parasut-navy.jpg',
  'TR-3N8V5X9Q': '/garments/kemeja-linen-putih.jpg',
  'TR-X4DA9R1D': '/garments/kemeja-oxford-abu.jpg',
  'TR-R38V4K6K': '/garments/kemeja-flannel-merah.jpg',
  'TR-S29W5M5J': '/garments/hoodie-zip-maroon.jpg',
  'TR-K83P8E2R': '/garments/cardigan-wol-abu.jpg',
  'TR-D45G2Y8Y': '/garments/rompi-parasut-hitam.jpg',
  'TR-E54H3Z7X': '/garments/sweater-rajut-mustard.jpg',
  'TR-18HE4W6Z': '/garments/gamis-satin-cream.jpg',
  'TR-2B8C4F6M': '/garments/celana-chino-khaki.jpg',
  'TR-3D9E5G7N': '/garments/dress-midi-terracotta.jpg',
};

const CATEGORY_FALLBACK_PHOTOS: Record<GarmentCategory, string> = {
  top: '/garments/kemeja-linen-putih.jpg',
  bottom: '/garments/celana-denim-indigo.jpg',
  dress: '/garments/rok-bunga-vintage.jpg',
  outerwear: '/garments/jaket-parasut-navy.jpg',
  other: '/garments/syal-wol-olive.jpg',
};

const COLOR_SWATCH_RULES: Array<{ keywords: string[]; hex: string; isLight: boolean }> = [
  { keywords: ['hitam', 'black'], hex: '#1c1917', isLight: false },
  { keywords: ['putih', 'white', 'cream', 'krem'], hex: '#f5f5f4', isLight: true },
  { keywords: ['indigo', 'navy', 'dongker'], hex: '#1e3a5f', isLight: false },
  { keywords: ['biru', 'blue'], hex: '#2563eb', isLight: false },
  { keywords: ['merah', 'red', 'marun'], hex: '#b91c1c', isLight: false },
  { keywords: ['cokelat', 'coklat', 'brown'], hex: '#5c4033', isLight: false },
  { keywords: ['olive', 'zaitun'], hex: '#556b2f', isLight: false },
  { keywords: ['sage', 'hijau', 'green'], hex: '#5b7a5e', isLight: false },
  { keywords: ['kuning', 'yellow', 'mustard', 'ochre'], hex: '#ca8a04', isLight: false },
  { keywords: ['abu', 'grey', 'gray', 'slate'], hex: '#78716c', isLight: false },
];

/**
 * Resolves the studio garment photograph for explore cards and digital passport pages.
 * Prioritizes user-uploaded signed photo URLs, curated seeded photography, then category fallbacks.
 */
export function resolveGarmentPhoto(
  publicCode: string,
  category: GarmentCategory,
  photoUrl?: string | null,
): string {
  const trimmedUrl = photoUrl?.trim();
  if (trimmedUrl) {
    return trimmedUrl;
  }

  const normalizedCode = publicCode.trim().toUpperCase();
  const seededPhoto = SEEDED_GARMENT_PHOTOS[normalizedCode];
  if (seededPhoto) {
    return seededPhoto;
  }

  return CATEGORY_FALLBACK_PHOTOS[category];
}

/**
 * Maps Indonesian or English garment color names to a representative CSS hex swatch.
 */
export function resolveColorSwatch(color: string | null): { hex: string; isLight: boolean } {
  const normalized = (color || '').toLowerCase();
  let bestMatch: { idx: number; hex: string; isLight: boolean } | null = null;

  for (const rule of COLOR_SWATCH_RULES) {
    for (const kw of rule.keywords) {
      const idx = normalized.indexOf(kw);
      if (idx !== -1 && (bestMatch === null || idx < bestMatch.idx)) {
        bestMatch = { idx, hex: rule.hex, isLight: rule.isLight };
      }
    }
  }

  return bestMatch
    ? { hex: bestMatch.hex, isLight: bestMatch.isLight }
    : { hex: '#57534e', isLight: false };
}
