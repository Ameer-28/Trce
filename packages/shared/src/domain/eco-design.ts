import { classifyFiber } from './classify-fiber';
import { recommendRoute } from './recommend-route';
import type { FiberItem } from '../schemas/fiber';
import type { BrandEcoDesignOutput } from '../schemas/b2b';

/**
 * Asisten Desain Sirkular (Eco-Design Assistant) untuk Desainer Merek B2B (T-205).
 * Mengevaluasi komposisi bahan pada tahap desain sebelum garmen diproduksi massal.
 */
export function evaluateEcoDesign(fibers: FiberItem[]): BrandEcoDesignOutput {
  const source = fibers.length > 0 ? 'label' : 'unknown';
  const fiberClass = classifyFiber(source, fibers);
  const routeResult = recommendRoute({
    condition: 'not_wearable',
    fiber_class: fiberClass,
    composition_source: source,
    verified: true,
  });

  const hasElastane = fibers.some((f) => f.fiber_type === 'elastane');
  const isPureCellulose = fiberClass === 'cellulose_pure';
  const isPureSynthetic = fiberClass === 'synthetic_pure';
  const monoMaterial = (isPureCellulose || isPureSynthetic) && !hasElastane;

  let recyclabilityScore: 'A' | 'B' | 'C' | 'D';
  let designRecommendation: string;

  if (monoMaterial) {
    recyclabilityScore = 'A';
    designRecommendation =
      'Desain sirkular optimal! Pakaian mono-material murni tanpa serat elastane dapat langsung diproses oleh fasilitas daur ulang mekanis dan kimia serat tanpa risiko kontaminasi mesin shredder.';
  } else if (hasElastane && (isPureCellulose || fiberClass === 'blend')) {
    recyclabilityScore = 'B';
    designRecommendation =
      'Kandungan elastane/spandeks dapat mengganggu pisau shredder daur ulang mekanis. Jika elastane diperlukan untuk kelenturan, pertimbangkan konstruksi rajut mekanis stretch atau pastikan kandungan elastane di bawah 1%.';
  } else if (fiberClass === 'blend') {
    recyclabilityScore = 'C';
    designRecommendation =
      'Campuran serat alami dan sintetis (polycotton blend) memerlukan teknologi pemisahan kimia khusus yang jarang tersedia di Indonesia. Pakaian ini akan diarahkan ke rute downcycle/upcycle.';
  } else {
    recyclabilityScore = 'D';
    designRecommendation =
      'Komposisi tidak diketahui atau mengandung serat kompleks yang sulit diidentifikasi. Pakaian berisiko berakhir di pemilahan manual tanpa jaminan daur ulang bernilai tinggi.';
  }

  return {
    fiber_class: fiberClass,
    mono_material: monoMaterial,
    recyclability_score: recyclabilityScore,
    recommended_route: routeResult.route,
    design_recommendation: designRecommendation,
  };
}
