import {
  recommendRoute,
  type CompositionSource,
  type FiberClass,
  type GarmentStatus,
  type RouteType,
} from '@trce/shared';
import { statisticsRepository } from '../repositories/statistics-repository.js';

export interface PlatformStatistics {
  garments: {
    total: number;
    by_fiber_class: Record<FiberClass, number>;
    by_route: Record<RouteType, number>;
    by_status: Record<GarmentStatus, number>;
  };
  drop_points: {
    total: number;
    active: number;
    cities_count: number;
  };
  batches: {
    total: number;
    open: number;
    sealed: number;
    handed_over: number;
    batched_items_total: number;
  };
}

export class StatisticsService {
  async getPlatformStatistics(): Promise<PlatformStatistics> {
    const [garmentRows, dropPointRows, batchRows] = await Promise.all([
      statisticsRepository.getGarmentsForStats(),
      statisticsRepository.getDropPointsForStats(),
      statisticsRepository.getBatchesForStats(),
    ]);

    const fiberClassCounts: Record<FiberClass, number> = {
      cellulose_pure: 0,
      synthetic_pure: 0,
      other_pure: 0,
      blend: 0,
      unknown: 0,
    };

    const routeCounts: Record<RouteType, number> = {
      reuse: 0,
      repair: 0,
      recycle_cellulose: 0,
      recycle_synthetic: 0,
      downcycle_blend: 0,
      manual_sort: 0,
    };

    const statusCounts: Record<GarmentStatus, number> = {
      active: 0,
      listed: 0,
      reserved: 0,
      at_drop_point: 0,
      handed_over: 0,
    };

    for (const g of garmentRows) {
      if (g.fiber_class in fiberClassCounts) {
        fiberClassCounts[g.fiber_class]++;
      }
      if (g.status in statusCounts) {
        statusCounts[g.status]++;
      }

      const rec = recommendRoute({
        fiber_class: g.fiber_class,
        condition: g.condition,
        composition_source: (g.composition_source || 'unknown') as CompositionSource,
        verified: Boolean(g.verified_at),
      });

      if (rec.route in routeCounts) {
        routeCounts[rec.route]++;
      }
    }

    const uniqueCities = new Set(dropPointRows.map((d) => d.city));
    const activeDropPoints = dropPointRows.filter((d) => d.is_active).length;

    let openBatches = 0;
    let sealedBatches = 0;
    let handedOverBatches = 0;
    let batchedItemsTotal = 0;

    for (const b of batchRows) {
      if (b.status === 'open') openBatches++;
      else if (b.status === 'sealed') sealedBatches++;
      else if (b.status === 'handed_over') handedOverBatches++;

      const count = Array.isArray(b.items) && b.items[0]?.count ? b.items[0].count : 0;
      batchedItemsTotal += count;
    }

    return {
      garments: {
        total: garmentRows.length,
        by_fiber_class: fiberClassCounts,
        by_route: routeCounts,
        by_status: statusCounts,
      },
      drop_points: {
        total: dropPointRows.length,
        active: activeDropPoints,
        cities_count: uniqueCities.size,
      },
      batches: {
        total: batchRows.length,
        open: openBatches,
        sealed: sealedBatches,
        handed_over: handedOverBatches,
        batched_items_total: batchedItemsTotal,
      },
    };
  }
}

export const statisticsService = new StatisticsService();
