import type { FiberType } from '../enums';
import type { FiberItem } from '../schemas/fiber';

export interface ParseCareLabelResult {
  fibers: FiberItem[];
  confidence: 'high' | 'medium' | 'low';
  totalPercentage: number;
  rawMatches: Array<{ raw: string; fiber_type: FiberType; percentage: number }>;
}

const FIBER_SYNONYMS: Record<FiberType, string[]> = {
  cotton: ['cotton', 'katun', 'coton', 'baumwolle', 'algodon', 'algodón'],
  linen: ['linen', 'flax', 'len', 'lina'],
  viscose: ['viscose', 'viskosa', 'rayon', 'modal', 'lyocell', 'tencel'],
  polyester: ['polyester', 'poliester', 'pes', 'terylene', 'dacron'],
  nylon: ['nylon', 'nilon', 'polyamide', 'poliamida', 'pa'],
  acrylic: ['acrylic', 'akrilik', 'polyacrylic'],
  wool: ['wool', 'wol', 'laine', 'merino', 'cashmere', 'kasmir'],
  elastane: ['elastane', 'elastana', 'spandex', 'spandeks', 'lycra', 'elastan', 'el'],
  other: ['silk', 'sutera', 'sutra', 'hemp', 'ramie', 'bambu', 'bamboo', 'jute'],
};

/**
 * Normalisasi token nama serat ke FiberType standar Trce.
 */
function matchFiberType(name: string): FiberType | null {
  const clean = name.toLowerCase().trim();
  // 1. Cek exact match dulu
  for (const [fiberType, synonyms] of Object.entries(FIBER_SYNONYMS)) {
    if (synonyms.some((syn) => clean === syn)) {
      return fiberType as FiberType;
    }
  }
  // 2. Cek prefix / includes hanya untuk synonym dengan panjang >= 4
  for (const [fiberType, synonyms] of Object.entries(FIBER_SYNONYMS)) {
    for (const syn of synonyms) {
      if (syn.length >= 4 && (clean.startsWith(syn) || clean.includes(syn))) {
        return fiberType as FiberType;
      }
    }
  }
  return null;
}

/**
 * Mengekstrak komposisi serat tekstil dari teks care label atau deskripsi produk.
 * Mendukung format:
 * - "100% Cotton" / "95% Katun 5% Spandeks"
 * - "Cotton 100%" / "Katun 95%, Elastane 5%"
 */
export function parseCareLabelText(text: string): ParseCareLabelResult {
  if (!text || typeof text !== 'string') {
    return { fibers: [], confidence: 'low', totalPercentage: 0, rawMatches: [] };
  }

  const rawMatches: Array<{ raw: string; fiber_type: FiberType; percentage: number }> = [];
  const foundFiberMap = new Map<FiberType, number>();

  // Pattern 1: <angka>% <spasi> <kata serat> (misal: "95% Cotton", "5 % Spandex", "100% Katun")
  const regexPercentFirst = /(\d{1,3})\s*%\s*([a-zA-ZÀ-ÿ]+)/gi;
  let match: RegExpExecArray | null;

  while ((match = regexPercentFirst.exec(text)) !== null) {
    const rawPct = match[1];
    const fiberWord = match[2];
    if (rawPct && fiberWord) {
      const percentage = parseInt(rawPct, 10);
      const fiberType = matchFiberType(fiberWord);

      if (fiberType && percentage > 0 && percentage <= 100) {
        rawMatches.push({ raw: match[0], fiber_type: fiberType, percentage });
        foundFiberMap.set(fiberType, (foundFiberMap.get(fiberType) || 0) + percentage);
      }
    }
  }

  // Jika Pattern 1 belum menemukan serat apa pun, coba Pattern 2: <kata serat> <spasi> <angka>%
  if (foundFiberMap.size === 0) {
    const regexFiberFirst = /([a-zA-ZÀ-ÿ]+)\s*[:=-]?\s*(\d{1,3})\s*%/gi;
    while ((match = regexFiberFirst.exec(text)) !== null) {
      const fiberWord = match[1];
      const rawPct = match[2];
      if (fiberWord && rawPct) {
        const percentage = parseInt(rawPct, 10);
        const fiberType = matchFiberType(fiberWord);

        if (fiberType && percentage > 0 && percentage <= 100) {
          rawMatches.push({ raw: match[0], fiber_type: fiberType, percentage });
          foundFiberMap.set(fiberType, (foundFiberMap.get(fiberType) || 0) + percentage);
        }
      }
    }
  }

  const fibers: FiberItem[] = Array.from(foundFiberMap.entries()).map(([fiber_type, percentage]) => ({
    fiber_type,
    percentage,
  }));

  const totalPercentage = fibers.reduce((sum, f) => sum + f.percentage, 0);

  let confidence: 'high' | 'medium' | 'low' = 'low';
  if (totalPercentage === 100 && fibers.length > 0) {
    confidence = 'high';
  } else if (totalPercentage > 0 && totalPercentage <= 100) {
    confidence = 'medium';
  }

  return {
    fibers,
    confidence,
    totalPercentage,
    rawMatches,
  };
}
