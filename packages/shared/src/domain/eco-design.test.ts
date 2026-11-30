import { describe, expect, it } from 'vitest';
import { evaluateEcoDesign } from './eco-design';

describe('evaluateEcoDesign (T-205 B2B Eco-Design Assistant)', () => {
  it('evaluates 100% cotton as Score A mono-material', () => {
    const res = evaluateEcoDesign([{ fiber_type: 'cotton', percentage: 100 }]);
    expect(res.recyclability_score).toBe('A');
    expect(res.mono_material).toBe(true);
    expect(res.fiber_class).toBe('cellulose_pure');
    expect(res.recommended_route).toBe('recycle_cellulose');
  });

  it('evaluates cotton with elastane as Score B', () => {
    const res = evaluateEcoDesign([
      { fiber_type: 'cotton', percentage: 95 },
      { fiber_type: 'elastane', percentage: 5 },
    ]);
    expect(res.recyclability_score).toBe('B');
    expect(res.mono_material).toBe(false);
    expect(res.fiber_class).toBe('blend');
  });

  it('evaluates polycotton blend (60/40) as Score C', () => {
    const res = evaluateEcoDesign([
      { fiber_type: 'cotton', percentage: 60 },
      { fiber_type: 'polyester', percentage: 40 },
    ]);
    expect(res.recyclability_score).toBe('C');
    expect(res.recommended_route).toBe('downcycle_blend');
  });

  it('evaluates empty or unknown fibers as Score D', () => {
    const res = evaluateEcoDesign([]);
    expect(res.recyclability_score).toBe('D');
    expect(res.recommended_route).toBe('manual_sort');
  });
});
