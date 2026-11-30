import {
  type Database,
  type RouteType,
} from '@trce/shared';

import { supabaseAdmin } from '../lib/supabase.js';
import { logger } from '../lib/logger.js';
import { withRpcRetry } from '../lib/rpc-retry.js';

export type DropPointRow = Database['public']['Tables']['drop_points']['Row'];
export type HandoverIntentRow = Database['public']['Tables']['handover_intents']['Row'];
export type NearbyDropPointRow = Omit<DropPointRow, 'operator_id'> & {
  distance_km?: number;
};

export interface FindDropPointsOptions {
  route?: RouteType;
  city?: string;
}

export class DropPointRepository {
  private cache = new Map<string, { data: DropPointRow[]; expiresAt: number }>();
  private inFlight = new Map<string, Promise<DropPointRow[]>>();
  private ttlMs = 60_000;
  private enableCache = true;
  private enableCoalescing = true;
  private cacheGeneration = 0;
  private queryCount = 0;
  private readonly maxEntries = 500;

  clearCache(): void {
    this.cacheGeneration++;
    this.cache.clear();
    this.inFlight.clear();
  }

  setTtlMs(ms: number): void {
    this.ttlMs = ms;
  }

  setEnableCache(enabled: boolean): void {
    this.enableCache = enabled;
  }

  setEnableCoalescing(enabled: boolean): void {
    this.enableCoalescing = enabled;
  }

  getQueryCount(): number {
    return this.queryCount;
  }

  resetQueryCount(): void {
    this.queryCount = 0;
  }

  getCacheSize(): number {
    return this.cache.size;
  }

  async findActive(options?: FindDropPointsOptions): Promise<DropPointRow[]> {
    const cacheKey = `${options?.route || '*'}:${options?.city?.trim().toLowerCase() || '*'}`;

    if (this.enableCache && this.ttlMs > 0) {
      const cached = this.cache.get(cacheKey);
      const now = Date.now();
      if (cached && cached.expiresAt > now) {
        return cached.data;
      }
    }

    if (this.enableCoalescing) {
      const running = this.inFlight.get(cacheKey);
      if (running) {
        return running;
      }
    }

    const currentGeneration = this.cacheGeneration;

    const fetchPromise = (async () => {
      try {
        this.queryCount++;
        let query = supabaseAdmin
          .from('drop_points')
          .select('*')
          .eq('is_active', true);

        if (options?.city && options.city.trim().length > 0) {
          query = query.ilike('city', `%${options.city.trim()}%`);
        }

        if (options?.route) {
          query = query.contains('accepted_routes', [options.route]);
        }

        const { data, error } = await query;

        if (error) {
          throw error;
        }

        const result = (data || []) as DropPointRow[];
        if (this.enableCache && this.ttlMs > 0 && currentGeneration === this.cacheGeneration) {
          if (this.cache.size >= this.maxEntries) {
            const oldestKey = this.cache.keys().next().value;
            if (oldestKey) this.cache.delete(oldestKey);
          }
          this.cache.set(cacheKey, { data: result, expiresAt: Date.now() + this.ttlMs });
        }
        return result;
      } finally {
        if (this.enableCoalescing) {
          this.inFlight.delete(cacheKey);
        }
      }
    })();

    if (this.enableCoalescing) {
      this.inFlight.set(cacheKey, fetchPromise);
    }
    return fetchPromise;
  }

  /**
   * Pencarian titik kumpul terdekat berbasis PostGIS spatial index (T-203).
   * Menghasilkan titik kumpul berurutan dari yang terdekat dalam radius km tertentu.
   * Mengembalikan null jika fungsi RPC belum terpasang sehingga service dapat fallback ke Haversine.
   */
  async findNearbySpatial(options: {
    latitude: number;
    longitude: number;
    radiusKm?: number;
    route?: RouteType;
    city?: string;
    limit?: number;
  }): Promise<NearbyDropPointRow[] | null> {
    try {
      return await withRpcRetry('fn_nearby_drop_points', async () => {
        const { data, error } = await supabaseAdmin.rpc('fn_nearby_drop_points', {
          p_latitude: options.latitude,
          p_longitude: options.longitude,
          p_radius_km: options.radiusKm ?? 50.0,
          p_route: options.route ?? null,
          p_city: options.city ?? null,
          p_limit: options.limit ?? 20,
        });

        if (error) {
          logger.warn('PostGIS fn_nearby_drop_points error, fallback ke Haversine', {
            errorCode: error.code,
          });
          return null;
        }

        if (!data) {
          return null;
        }

        return data as NearbyDropPointRow[];
      });
    } catch (err) {
      const errorCode = err instanceof Error ? err.name : 'UNKNOWN_ERROR';
      logger.warn('Eksepsi saat memanggil PostGIS spatial search, fallback ke Haversine', {
        errorCode,
      });
      return null;
    }
  }

  async findById(id: string): Promise<DropPointRow | null> {
    const { data, error } = await supabaseAdmin
      .from('drop_points')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data as DropPointRow | null;
  }

  async createHandoverIntent(params: {
    garment_id: string;
    owner_id: string;
    drop_point_id: string;
    token_hash: string;
    expires_at: string;
    metadata?: Record<string, unknown>;
  }): Promise<HandoverIntentRow> {
    // 1. Invalidate any existing active intent for this garment
    const nowIso = new Date().toISOString();
    const { error: invalidateError } = await supabaseAdmin
      .from('handover_intents')
      .update({ used_at: nowIso })
      .eq('garment_id', params.garment_id)
      .is('used_at', null);

    if (invalidateError) {
      throw invalidateError;
    }

    // 2. Insert new handover intent
    const { data, error } = await supabaseAdmin
      .from('handover_intents')
      .insert({
        garment_id: params.garment_id,
        owner_id: params.owner_id,
        drop_point_id: params.drop_point_id,
        token_hash: params.token_hash,
        expires_at: params.expires_at,
        attempts: 0,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    // 3. Log custody event (append-only)
    const { error: eventError } = await supabaseAdmin
      .from('custody_events')
      .insert({
        garment_id: params.garment_id,
        event_type: 'handover_initiated',
        actor_id: params.owner_id,
        drop_point_id: params.drop_point_id,
        metadata: (params.metadata ?? {}) as Database['public']['Tables']['custody_events']['Insert']['metadata'],
      });

    if (eventError) {
      throw eventError;
    }

    return data as HandoverIntentRow;
  }

  async findActiveIntentByGarmentId(garmentId: string): Promise<HandoverIntentRow | null> {
    const nowIso = new Date().toISOString();
    const { data, error } = await supabaseAdmin
      .from('handover_intents')
      .select('*')
      .eq('garment_id', garmentId)
      .is('used_at', null)
      .gt('expires_at', nowIso)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data as HandoverIntentRow | null;
  }
}

export const dropPointRepository = new DropPointRepository();
