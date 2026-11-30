import type {
  CompositionSource,
  FiberClass,
  GarmentCondition,
  RouteType,
} from '../enums';

export type RouteConfidence = 'high' | 'medium' | 'low';

export type RouteReasonId =
  | 'wearable_reuse'
  | 'repairable_repair'
  | 'cellulose_pure_recycle'
  | 'synthetic_pure_recycle'
  | 'blend_downcycle'
  | 'other_pure_manual_sort'
  | 'untrusted_manual_sort'
  | 'unknown_manual_sort';

export interface RouteRecommendationInput {
  condition: GarmentCondition;
  fiber_class: FiberClass;
  composition_source: CompositionSource;
  verified?: boolean;
}

export interface RouteRecommendation {
  route: RouteType;
  confidence: RouteConfidence;
  reason_id: RouteReasonId;
}

/**
 * Menentukan rekomendasi rute akhir masa pakai pakaian berdasarkan kondisi,
 * kelas serat, dan tingkat kepercayaan data komposisi.
 * Fungsi murni (pure function).
 */
export function recommendRoute(input: RouteRecommendationInput): RouteRecommendation {
  const { condition, fiber_class, composition_source, verified = false } = input;

  // 1. Pakaian masih layak pakai -> pakai ulang (tukar / donasi)
  if (condition === 'wearable') {
    return {
      route: 'reuse',
      confidence: 'high',
      reason_id: 'wearable_reuse',
    };
  }

  // 2. Pakaian perlu perbaikan ringan -> bengkel permak / jahit
  if (condition === 'repairable') {
    return {
      route: 'repair',
      confidence: 'high',
      reason_id: 'repairable_repair',
    };
  }

  // 3. Pakaian tidak layak pakai (not_wearable)
  // Kepercayaan efektif: bersumber dari label fisik atau telah diverifikasi operator collector
  const isTrusted = composition_source === 'label' || verified;

  // Jika komposisi tidak diketahui
  if (fiber_class === 'unknown' || composition_source === 'unknown') {
    return {
      route: 'manual_sort',
      confidence: 'low',
      reason_id: 'unknown_manual_sort',
    };
  }

  // Jika perkiraan dan belum diverifikasi -> TIDAK BOLEH masuk batch serat murni otomatis
  if (!isTrusted) {
    return {
      route: 'manual_sort',
      confidence: 'low',
      reason_id: 'untrusted_manual_sort',
    };
  }

  // Data tepercaya: tentukan rute berdasarkan kelas serat
  if (fiber_class === 'cellulose_pure') {
    return {
      route: 'recycle_cellulose',
      confidence: 'high',
      reason_id: 'cellulose_pure_recycle',
    };
  }

  if (fiber_class === 'synthetic_pure') {
    return {
      route: 'recycle_synthetic',
      confidence: 'high',
      reason_id: 'synthetic_pure_recycle',
    };
  }

  if (fiber_class === 'blend') {
    return {
      route: 'downcycle_blend',
      confidence: 'medium',
      reason_id: 'blend_downcycle',
    };
  }

  // other_pure (wool / other)
  return {
    route: 'manual_sort',
    confidence: 'medium',
    reason_id: 'other_pure_manual_sort',
  };
}
