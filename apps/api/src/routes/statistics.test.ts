import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../app.js';
import { statisticsRepository } from '../repositories/statistics-repository.js';

describe('Public Statistics Route (/v1/public/statistics)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns factual platform statistics without carbon fabrication (T-105 · FR-036)', async () => {
    vi.spyOn(statisticsRepository, 'getGarmentsForStats').mockResolvedValueOnce([
      {
        id: 'g1',
        fiber_class: 'cellulose_pure',
        condition: 'wearable',
        composition_source: 'label',
        verified_at: '2026-11-19T00:00:00Z',
        status: 'active',
      },
      {
        id: 'g2',
        fiber_class: 'synthetic_pure',
        condition: 'not_wearable',
        composition_source: 'label',
        verified_at: '2026-11-19T00:00:00Z',
        status: 'at_drop_point',
      },
      {
        id: 'g3',
        fiber_class: 'blend',
        condition: 'repairable',
        composition_source: 'estimated',
        verified_at: null,
        status: 'listed',
      },
    ]);

    vi.spyOn(statisticsRepository, 'getDropPointsForStats').mockResolvedValueOnce([
      { id: 'dp1', city: 'Jakarta Selatan', is_active: true },
      { id: 'dp2', city: 'Bandung', is_active: true },
      { id: 'dp3', city: 'Bandung', is_active: false },
    ]);

    vi.spyOn(statisticsRepository, 'getBatchesForStats').mockResolvedValueOnce([
      { id: 'b1', status: 'open', items: [{ count: 5 }] },
      { id: 'b2', status: 'sealed', items: [{ count: 3 }] },
      { id: 'b3', status: 'handed_over', items: [{ count: 12 }] },
    ]);

    const res = await app.request('/v1/public/statistics');
    expect(res.status).toBe(200);

    const body = await res.json();
    const data = body.data;

    // Garments verification
    expect(data.garments.total).toBe(3);
    expect(data.garments.by_fiber_class.cellulose_pure).toBe(1);
    expect(data.garments.by_fiber_class.synthetic_pure).toBe(1);
    expect(data.garments.by_fiber_class.blend).toBe(1);
    expect(data.garments.by_fiber_class.unknown).toBe(0);

    // Route recommendations verification (pure domain logic)
    expect(data.garments.by_route.reuse).toBe(1); // g1: wearable -> reuse
    expect(data.garments.by_route.recycle_synthetic).toBe(1); // g2: not_wearable + synthetic_pure -> recycle_synthetic
    expect(data.garments.by_route.repair).toBe(1); // g3: repairable -> repair

    // Drop points verification
    expect(data.drop_points.total).toBe(3);
    expect(data.drop_points.active).toBe(2);
    expect(data.drop_points.cities_count).toBe(2);

    // Batches verification
    expect(data.batches.total).toBe(3);
    expect(data.batches.open).toBe(1);
    expect(data.batches.sealed).toBe(1);
    expect(data.batches.handed_over).toBe(1);
    expect(data.batches.batched_items_total).toBe(20);

    // Strict no-greenwashing verification: no carbon/waste fabricated metrics
    expect(body).not.toHaveProperty('carbon_saved');
    expect(body).not.toHaveProperty('co2_reduced');
    expect(body).not.toHaveProperty('waste_diverted_kg');
  });
});
