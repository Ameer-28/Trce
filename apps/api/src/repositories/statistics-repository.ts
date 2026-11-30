import {
  type FiberClass,
  type GarmentCondition,
  type GarmentStatus,
} from '@trce/shared';
import { supabaseAdmin } from '../lib/supabase.js';

export interface GarmentStatsRow {
  id: string;
  fiber_class: FiberClass;
  condition: GarmentCondition;
  composition_source: string;
  verified_at: string | null;
  status: GarmentStatus;
}

export interface DropPointStatsRow {
  id: string;
  city: string;
  is_active: boolean;
}

export interface BatchStatsRow {
  id: string;
  status: 'open' | 'sealed' | 'handed_over';
  items?: Array<{ count: number }>;
}

export class StatisticsRepository {
  async getGarmentsForStats(): Promise<GarmentStatsRow[]> {
    const { data, error } = await supabaseAdmin
      .from('garments')
      .select('id, fiber_class, condition, composition_source, verified_at, status');

    if (error) throw error;
    return (data || []) as GarmentStatsRow[];
  }

  async getDropPointsForStats(): Promise<DropPointStatsRow[]> {
    const { data, error } = await supabaseAdmin
      .from('drop_points')
      .select('id, city, is_active');

    if (error) throw error;
    return (data || []) as DropPointStatsRow[];
  }

  async getBatchesForStats(): Promise<BatchStatsRow[]> {
    const { data, error } = await supabaseAdmin
      .from('batches')
      .select('id, status, items:batch_items(count)');

    if (error) throw error;
    return (data || []) as BatchStatsRow[];
  }
}

export const statisticsRepository = new StatisticsRepository();
