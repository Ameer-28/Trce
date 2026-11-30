import { describe, expect, it } from 'vitest';
import { classifyFiber } from './classify-fiber';

describe('classifyFiber (FR-020)', () => {
  it('1. returns unknown when source is unknown with empty fibers', () => {
    expect(classifyFiber('unknown', [])).toBe('unknown');
  });

  it('2. returns unknown when source is unknown even if fibers are supplied', () => {
    expect(
      classifyFiber('unknown', [
        { fiber_type: 'cotton', percentage: 100 },
      ]),
    ).toBe('unknown');
  });

  it('3. returns unknown when fibers array is empty even if source is label', () => {
    expect(classifyFiber('label', [])).toBe('unknown');
  });

  it('4. returns blend if elastane is present even at 1%', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 99 },
        { fiber_type: 'elastane', percentage: 1 },
      ]),
    ).toBe('blend');
  });

  it('5. returns blend if elastane is present in synthetic blend', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'polyester', percentage: 95 },
        { fiber_type: 'elastane', percentage: 5 },
      ]),
    ).toBe('blend');
  });

  it('6. returns cellulose_pure for 100% single cellulose fiber (cotton)', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 100 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('7. returns cellulose_pure for 100% linen', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'linen', percentage: 100 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('8. returns cellulose_pure for 100% viscose', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'viscose', percentage: 100 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('9. returns cellulose_pure for combined cellulose fibers summing to 100 (cotton 50 + linen 50)', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 50 },
        { fiber_type: 'linen', percentage: 50 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('10. returns cellulose_pure at exact 95% boundary for cellulose', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 95 },
        { fiber_type: 'polyester', percentage: 5 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('11. returns cellulose_pure for multi-cellulose combination reaching 95%', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 50 },
        { fiber_type: 'linen', percentage: 30 },
        { fiber_type: 'viscose', percentage: 15 },
        { fiber_type: 'polyester', percentage: 5 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('12. returns blend just below boundary (94% cellulose + 6% synthetic)', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 94 },
        { fiber_type: 'polyester', percentage: 6 },
      ]),
    ).toBe('blend');
  });

  it('13. returns synthetic_pure for 100% polyester', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'polyester', percentage: 100 },
      ]),
    ).toBe('synthetic_pure');
  });

  it('14. returns synthetic_pure for 100% nylon', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'nylon', percentage: 100 },
      ]),
    ).toBe('synthetic_pure');
  });

  it('15. returns synthetic_pure for 100% acrylic', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'acrylic', percentage: 100 },
      ]),
    ).toBe('synthetic_pure');
  });

  it('16. returns synthetic_pure at exact 95% boundary for single synthetic', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'polyester', percentage: 95 },
        { fiber_type: 'nylon', percentage: 5 },
      ]),
    ).toBe('synthetic_pure');
  });

  it('17. returns blend for mixed synthetics below 95% single threshold (50% poly + 50% nylon)', () => {
    // Note: poliester and nylon have different chemical polymers -> blend
    expect(
      classifyFiber('label', [
        { fiber_type: 'polyester', percentage: 50 },
        { fiber_type: 'nylon', percentage: 50 },
      ]),
    ).toBe('blend');
  });

  it('18. returns blend at 94% synthetic threshold (94% poly + 6% nylon)', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'polyester', percentage: 94 },
        { fiber_type: 'nylon', percentage: 6 },
      ]),
    ).toBe('blend');
  });

  it('19. returns other_pure for 100% wool', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'wool', percentage: 100 },
      ]),
    ).toBe('other_pure');
  });

  it('20. returns other_pure at 95% wool boundary', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'wool', percentage: 95 },
        { fiber_type: 'cotton', percentage: 5 },
      ]),
    ).toBe('other_pure');
  });

  it('21. returns blend for 94% wool + 6% cotton', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'wool', percentage: 94 },
        { fiber_type: 'cotton', percentage: 6 },
      ]),
    ).toBe('blend');
  });

  it('22. is order-invariant when fiber list order is randomized', () => {
    const orderA = [
      { fiber_type: 'polyester' as const, percentage: 5 },
      { fiber_type: 'cotton' as const, percentage: 95 },
    ];
    const orderB = [
      { fiber_type: 'cotton' as const, percentage: 95 },
      { fiber_type: 'polyester' as const, percentage: 5 },
    ];
    expect(classifyFiber('label', orderA)).toBe(classifyFiber('label', orderB));
    expect(classifyFiber('label', orderA)).toBe('cellulose_pure');
  });

  it('23. aggregates duplicated fiber entries properly', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 60 },
        { fiber_type: 'cotton', percentage: 35 },
        { fiber_type: 'polyester', percentage: 5 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('24. works properly with estimated source (classification algorithm is identical to label)', () => {
    expect(
      classifyFiber('estimated', [
        { fiber_type: 'cotton', percentage: 100 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('25. returns other_pure for 100% other fiber', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'other', percentage: 100 },
      ]),
    ).toBe('other_pure');
  });

  it('26. ignores items with percentage <= 0', () => {
    expect(
      classifyFiber('label', [
        { fiber_type: 'cotton', percentage: 100 },
        { fiber_type: 'elastane', percentage: 0 },
      ]),
    ).toBe('cellulose_pure');
  });

  it('27. handles default fibers argument when not passed', () => {
    expect(classifyFiber('label')).toBe('unknown');
  });
});

