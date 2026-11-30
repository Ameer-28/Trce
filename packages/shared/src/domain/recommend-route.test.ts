import { describe, expect, it } from 'vitest';
import {
  recommendRoute,
  type RouteRecommendationInput,
  type RouteRecommendation,
} from './recommend-route';

describe('recommendRoute (FR-021 · T-021 · T-022 · R-206)', () => {
  interface TestCase {
    desc: string;
    input: RouteRecommendationInput;
    expected: RouteRecommendation;
  }

  const testCases: TestCase[] = [
    // 1-3. Wearable -> reuse (high)
    {
      desc: 'wearable + cellulose_pure + label -> reuse',
      input: { condition: 'wearable', fiber_class: 'cellulose_pure', composition_source: 'label' },
      expected: { route: 'reuse', confidence: 'high', reason_id: 'wearable_reuse' },
    },
    {
      desc: 'wearable + blend + unverified estimated -> reuse',
      input: { condition: 'wearable', fiber_class: 'blend', composition_source: 'estimated', verified: false },
      expected: { route: 'reuse', confidence: 'high', reason_id: 'wearable_reuse' },
    },
    {
      desc: 'wearable + unknown composition -> reuse',
      input: { condition: 'wearable', fiber_class: 'unknown', composition_source: 'unknown' },
      expected: { route: 'reuse', confidence: 'high', reason_id: 'wearable_reuse' },
    },

    // 4-6. Repairable -> repair (high)
    {
      desc: 'repairable + cellulose_pure + label -> repair',
      input: { condition: 'repairable', fiber_class: 'cellulose_pure', composition_source: 'label' },
      expected: { route: 'repair', confidence: 'high', reason_id: 'repairable_repair' },
    },
    {
      desc: 'repairable + synthetic_pure + estimated -> repair',
      input: { condition: 'repairable', fiber_class: 'synthetic_pure', composition_source: 'estimated', verified: false },
      expected: { route: 'repair', confidence: 'high', reason_id: 'repairable_repair' },
    },
    {
      desc: 'repairable + other_pure + unknown -> repair',
      input: { condition: 'repairable', fiber_class: 'other_pure', composition_source: 'unknown' },
      expected: { route: 'repair', confidence: 'high', reason_id: 'repairable_repair' },
    },

    // 7-8. not_wearable + cellulose_pure -> recycle_cellulose (high)
    {
      desc: 'not_wearable + cellulose_pure + label -> recycle_cellulose',
      input: { condition: 'not_wearable', fiber_class: 'cellulose_pure', composition_source: 'label' },
      expected: { route: 'recycle_cellulose', confidence: 'high', reason_id: 'cellulose_pure_recycle' },
    },
    {
      desc: 'not_wearable + cellulose_pure + verified estimated -> recycle_cellulose',
      input: { condition: 'not_wearable', fiber_class: 'cellulose_pure', composition_source: 'estimated', verified: true },
      expected: { route: 'recycle_cellulose', confidence: 'high', reason_id: 'cellulose_pure_recycle' },
    },

    // 9-10. not_wearable + synthetic_pure -> recycle_synthetic (high)
    {
      desc: 'not_wearable + synthetic_pure + label -> recycle_synthetic',
      input: { condition: 'not_wearable', fiber_class: 'synthetic_pure', composition_source: 'label' },
      expected: { route: 'recycle_synthetic', confidence: 'high', reason_id: 'synthetic_pure_recycle' },
    },
    {
      desc: 'not_wearable + synthetic_pure + verified estimated -> recycle_synthetic',
      input: { condition: 'not_wearable', fiber_class: 'synthetic_pure', composition_source: 'estimated', verified: true },
      expected: { route: 'recycle_synthetic', confidence: 'high', reason_id: 'synthetic_pure_recycle' },
    },

    // 11-12. not_wearable + blend -> downcycle_blend (medium)
    {
      desc: 'not_wearable + blend + label -> downcycle_blend',
      input: { condition: 'not_wearable', fiber_class: 'blend', composition_source: 'label' },
      expected: { route: 'downcycle_blend', confidence: 'medium', reason_id: 'blend_downcycle' },
    },
    {
      desc: 'not_wearable + blend + verified estimated -> downcycle_blend',
      input: { condition: 'not_wearable', fiber_class: 'blend', composition_source: 'estimated', verified: true },
      expected: { route: 'downcycle_blend', confidence: 'medium', reason_id: 'blend_downcycle' },
    },

    // 13-14. not_wearable + other_pure (wool/silk/other) -> manual_sort (medium)
    {
      desc: 'not_wearable + other_pure + label -> manual_sort (medium)',
      input: { condition: 'not_wearable', fiber_class: 'other_pure', composition_source: 'label' },
      expected: { route: 'manual_sort', confidence: 'medium', reason_id: 'other_pure_manual_sort' },
    },
    {
      desc: 'not_wearable + other_pure + verified estimated -> manual_sort (medium)',
      input: { condition: 'not_wearable', fiber_class: 'other_pure', composition_source: 'estimated', verified: true },
      expected: { route: 'manual_sort', confidence: 'medium', reason_id: 'other_pure_manual_sort' },
    },

    // 15-18. not_wearable + unverified estimated data -> blocked from pure batch, routed to manual_sort (low)
    {
      desc: 'not_wearable + unverified estimated cellulose -> manual_sort (low, untrusted)',
      input: { condition: 'not_wearable', fiber_class: 'cellulose_pure', composition_source: 'estimated', verified: false },
      expected: { route: 'manual_sort', confidence: 'low', reason_id: 'untrusted_manual_sort' },
    },
    {
      desc: 'not_wearable + unverified estimated synthetic -> manual_sort (low, untrusted)',
      input: { condition: 'not_wearable', fiber_class: 'synthetic_pure', composition_source: 'estimated', verified: false },
      expected: { route: 'manual_sort', confidence: 'low', reason_id: 'untrusted_manual_sort' },
    },
    {
      desc: 'not_wearable + unverified estimated blend -> manual_sort (low, untrusted)',
      input: { condition: 'not_wearable', fiber_class: 'blend', composition_source: 'estimated', verified: false },
      expected: { route: 'manual_sort', confidence: 'low', reason_id: 'untrusted_manual_sort' },
    },
    {
      desc: 'not_wearable + unverified estimated other_pure -> manual_sort (low, untrusted)',
      input: { condition: 'not_wearable', fiber_class: 'other_pure', composition_source: 'estimated', verified: false },
      expected: { route: 'manual_sort', confidence: 'low', reason_id: 'untrusted_manual_sort' },
    },

    // 19-21. not_wearable + unknown composition / fiber_class -> manual_sort (low, unknown)
    {
      desc: 'not_wearable + unknown fiber_class -> manual_sort (low, unknown)',
      input: { condition: 'not_wearable', fiber_class: 'unknown', composition_source: 'label' },
      expected: { route: 'manual_sort', confidence: 'low', reason_id: 'unknown_manual_sort' },
    },
    {
      desc: 'not_wearable + unknown composition_source -> manual_sort (low, unknown)',
      input: { condition: 'not_wearable', fiber_class: 'cellulose_pure', composition_source: 'unknown' },
      expected: { route: 'manual_sort', confidence: 'low', reason_id: 'unknown_manual_sort' },
    },
    {
      desc: 'not_wearable + both unknown -> manual_sort (low, unknown)',
      input: { condition: 'not_wearable', fiber_class: 'unknown', composition_source: 'unknown' },
      expected: { route: 'manual_sort', confidence: 'low', reason_id: 'unknown_manual_sort' },
    },
  ];

  it.each(testCases)('$desc', ({ input, expected }) => {
    const result = recommendRoute(input);
    expect(result).toEqual(expected);
  });
});
