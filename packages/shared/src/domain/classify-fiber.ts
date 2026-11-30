import type { CompositionSource, FiberClass, FiberType } from '../enums';
import {
  CELLULOSE_FIBERS,
  FIBER_PURE_THRESHOLD,
  OTHER_PURE_FIBERS,
  SENSITIVE_BLENDING_FIBERS,
  SYNTHETIC_FIBERS,
} from './fiber-rules';

export interface FiberInput {
  fiber_type: FiberType;
  percentage: number;
}

/**
 * Mengklasifikasikan komposisi serat pakaian menjadi kelas serat (`fiber_class`).
 * Fungsi murni (pure function) tanpa efek samping atau I/O.
 *
 * @param source Asal sumber data ('label' | 'estimated' | 'unknown')
 * @param fibers Daftar jenis serat dan persentasenya (1-100)
 * @returns FiberClass ('cellulose_pure' | 'synthetic_pure' | 'other_pure' | 'blend' | 'unknown')
 */
export function classifyFiber(
  source: CompositionSource,
  fibers: readonly FiberInput[] = [],
): FiberClass {
  // 1. Jika sumber tidak diketahui atau tidak ada serat
  if (source === 'unknown' || !fibers || fibers.length === 0) {
    return 'unknown';
  }

  // Agregasi persentase per jenis serat (aman terhadap duplikasi atau urutan)
  const totals = new Map<FiberType, number>();
  for (const item of fibers) {
    if (item.percentage > 0) {
      const current = totals.get(item.fiber_type) || 0;
      totals.set(item.fiber_type, current + item.percentage);
    }
  }

  // 2. Ada elastane (berapa pun persentasenya -> blend)
  for (const sensitive of SENSITIVE_BLENDING_FIBERS) {
    if ((totals.get(sensitive) || 0) > 0) {
      return 'blend';
    }
  }

  // 3. Jumlah serat selulosa (cotton + linen + viscose) >= 95%
  let celluloseSum = 0;
  for (const cFiber of CELLULOSE_FIBERS) {
    celluloseSum += totals.get(cFiber) || 0;
  }
  if (celluloseSum >= FIBER_PURE_THRESHOLD) {
    return 'cellulose_pure';
  }

  // 4. Satu serat sintetis tunggal (polyester / nylon / acrylic) >= 95%
  for (const sFiber of SYNTHETIC_FIBERS) {
    if ((totals.get(sFiber) || 0) >= FIBER_PURE_THRESHOLD) {
      return 'synthetic_pure';
    }
  }

  // 5. Satu serat lain tunggal (wool / other) >= 95%
  for (const oFiber of OTHER_PURE_FIBERS) {
    if ((totals.get(oFiber) || 0) >= FIBER_PURE_THRESHOLD) {
      return 'other_pure';
    }
  }

  // 6. Selain itu adalah campuran (blend)
  return 'blend';
}
