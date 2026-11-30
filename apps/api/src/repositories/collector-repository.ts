import { type BatchStatus, type Database, type Json, type RouteType } from '@trce/shared';
import { supabaseAdmin } from '../lib/supabase.js';
import { withRpcRetry } from '../lib/rpc-retry.js';
import type { DropPointRow, HandoverIntentRow } from './drop-point-repository.js';
import type { GarmentFiberRow, GarmentRow } from './garment-repository.js';

export type BatchRow = Database['public']['Tables']['batches']['Row'];
export type BatchItemRow = Database['public']['Tables']['batch_items']['Row'];

export interface BatchItemWithGarment extends BatchItemRow {
  garment: GarmentRow & {
    fibers: GarmentFiberRow[];
  };
}

export interface BatchDetail extends BatchRow {
  drop_point: DropPointRow;
  items: BatchItemWithGarment[];
}

export interface BatchSummaryItem extends BatchRow {
  drop_point: {
    id: string;
    name: string;
    city: string;
    address: string | null;
  };
  total_items?: number;
}

const BATCH_ELIGIBLE_ROUTES = new Set<RouteType>([
  'recycle_cellulose',
  'recycle_synthetic',
  'downcycle_blend',
  'manual_sort',
]);

export class CollectorRepository {
  async findOperatorDropPoints(collectorId: string): Promise<DropPointRow[]> {
    // 1. Coba cari titik kumpul yang operator_id nya adalah collectorId
    const { data: directPoints, error: directError } = await supabaseAdmin
      .from('drop_points')
      .select('*')
      .eq('operator_id', collectorId)
      .eq('is_active', true)
      .order('name');

    if (directError) throw directError;

    if (directPoints && directPoints.length > 0) {
      return directPoints as DropPointRow[];
    }

    // 2. Jika belum ada titik kumpul yang di-assign khusus, ambil titik kumpul umum/sampel (is_active = true)
    const { data: generalPoints, error: generalError } = await supabaseAdmin
      .from('drop_points')
      .select('*')
      .eq('is_active', true)
      .order('city')
      .order('name');

    if (generalError) throw generalError;

    return (generalPoints || []) as DropPointRow[];
  }

  async findDropPointById(id: string): Promise<DropPointRow | null> {
    const { data, error } = await supabaseAdmin
      .from('drop_points')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as DropPointRow | null;
  }

  async findGarmentByPublicCode(
    publicCode: string,
  ): Promise<(GarmentRow & { fibers: GarmentFiberRow[] }) | null> {
    const { data, error } = await supabaseAdmin
      .from('garments')
      .select('*, fibers:garment_fibers(*)')
      .eq('public_code', publicCode)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      ...data,
      fibers: (data.fibers as GarmentFiberRow[]) || [],
    };
  }

  async findActiveIntentByGarmentId(garmentId: string): Promise<HandoverIntentRow | null> {
    const { data, error } = await supabaseAdmin
      .from('handover_intents')
      .select('*')
      .eq('garment_id', garmentId)
      .is('used_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data as HandoverIntentRow | null;
  }

  async updateIntentAttempts(intentId: string, attempts: number, markUsed = false): Promise<void> {
    const updatePayload: { attempts: number; used_at?: string } = {
      attempts,
    };
    if (markUsed) {
      updatePayload.used_at = new Date().toISOString();
    }

    const { error } = await supabaseAdmin
      .from('handover_intents')
      .update(updatePayload)
      .eq('id', intentId);

    if (error) throw error;
  }

  async executeDropOff(params: {
    garment_id: string;
    drop_point_id: string;
    collector_id: string;
    route: RouteType;
    verified?: {
      composition_source: string;
      fiber_class: string;
      fibers: Array<{ fiber_type: string; percentage: number }>;
    } | null;
  }): Promise<{ success: boolean; garment_id: string; batch_id: string | null; status: string }> {
    if (!BATCH_ELIGIBLE_ROUTES.has(params.route)) {
      if (params.verified && params.verified.fibers.length > 0) {
        const { error: delErr } = await supabaseAdmin
          .from('garment_fibers')
          .delete()
          .eq('garment_id', params.garment_id);
        if (delErr) throw delErr;

        const { error: insErr } = await supabaseAdmin.from('garment_fibers').insert(
          params.verified.fibers.map((f) => ({
            garment_id: params.garment_id,
            fiber_type: f.fiber_type as Database['public']['Enums']['fiber_type'],
            percentage: f.percentage,
          })),
        );
        if (insErr) throw insErr;

        const { error: verErr } = await supabaseAdmin
          .from('garments')
          .update({
            fiber_class: params.verified.fiber_class as Database['public']['Enums']['fiber_class'],
            composition_source: params.verified
              .composition_source as Database['public']['Enums']['composition_source'],
            verified_at: new Date().toISOString(),
            verified_by: params.collector_id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', params.garment_id);
        if (verErr) throw verErr;

        await supabaseAdmin.from('custody_events').insert({
          garment_id: params.garment_id,
          event_type: 'composition_verified',
          actor_id: params.collector_id,
          drop_point_id: params.drop_point_id,
          metadata: params.verified as unknown as Json,
        });
      }

      await supabaseAdmin
        .from('listings')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('garment_id', params.garment_id)
        .eq('status', 'open');

      const { error: gErr } = await supabaseAdmin
        .from('garments')
        .update({ status: 'at_drop_point', updated_at: new Date().toISOString() })
        .eq('id', params.garment_id);
      if (gErr) throw gErr;

      const { error: ceErr } = await supabaseAdmin.from('custody_events').insert({
        garment_id: params.garment_id,
        event_type: 'dropped_off',
        actor_id: params.collector_id,
        drop_point_id: params.drop_point_id,
        metadata: { route: params.route } as Json,
      });
      if (ceErr) throw ceErr;

      await supabaseAdmin
        .from('handover_intents')
        .update({ used_at: new Date().toISOString() })
        .eq('garment_id', params.garment_id)
        .is('used_at', null);

      return {
        success: true,
        garment_id: params.garment_id,
        batch_id: null,
        status: 'at_drop_point',
      };
    }

    return withRpcRetry('fn_drop_off', async () => {
      const { data, error } = await supabaseAdmin.rpc('fn_drop_off', {
        p_garment_id: params.garment_id,
        p_drop_point_id: params.drop_point_id,
        p_collector: params.collector_id,
        p_route: params.route,
        p_verified: (params.verified ?? undefined) as Json | undefined,
      });

      if (error) throw error;

      return data as {
        success: boolean;
        garment_id: string;
        batch_id: string | null;
        status: string;
      };
    });
  }

  async findBatches(options: {
    drop_point_id?: string;
    status?: BatchStatus;
    limit?: number;
  }): Promise<BatchSummaryItem[]> {
    let query = supabaseAdmin
      .from('batches')
      .select('*, drop_point:drop_points(id, name, city, address), items:batch_items(count)')
      .order('created_at', { ascending: false });

    if (options.drop_point_id) {
      query = query.eq('drop_point_id', options.drop_point_id);
    }

    if (options.status) {
      query = query.eq('status', options.status);
    }

    const limit = options.limit || 20;
    query = query.limit(limit);

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map((row) => {
      const itemsCount =
        Array.isArray(row.items) &&
        row.items[0] &&
        typeof (row.items[0] as { count: number }).count === 'number'
          ? (row.items[0] as { count: number }).count
          : undefined;

      return {
        ...row,
        drop_point: row.drop_point as {
          id: string;
          name: string;
          city: string;
          address: string | null;
        },
        total_items: itemsCount,
      };
    }) as BatchSummaryItem[];
  }

  async findBatchById(batchId: string): Promise<BatchDetail | null> {
    const { data, error } = await supabaseAdmin
      .from('batches')
      .select(
        '*, drop_point:drop_points(*), items:batch_items(*, garment:garments(*, fibers:garment_fibers(*)))',
      )
      .eq('id', batchId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    const formattedItems = ((data.items as unknown[]) || []).map((item) => {
      const itemRecord = item as Record<string, unknown>;
      const garmentRecord = itemRecord.garment as Record<string, unknown>;
      return {
        batch_id: itemRecord.batch_id as string,
        garment_id: itemRecord.garment_id as string,
        added_at: itemRecord.added_at as string,
        garment: {
          ...garmentRecord,
          fibers: (garmentRecord.fibers as GarmentFiberRow[]) || [],
        } as GarmentRow & { fibers: GarmentFiberRow[] },
      };
    });

    return {
      ...data,
      drop_point: data.drop_point as DropPointRow,
      items: formattedItems,
    } as BatchDetail;
  }

  async sealBatch(batchId: string, recipientName?: string): Promise<BatchRow> {
    const updatePayload: Database['public']['Tables']['batches']['Update'] = {
      status: 'sealed',
      sealed_at: new Date().toISOString(),
    };
    if (recipientName) {
      updatePayload.recipient_name = recipientName;
    }

    const { data, error } = await supabaseAdmin
      .from('batches')
      .update(updatePayload)
      .eq('id', batchId)
      .select()
      .single();

    if (error) throw error;
    return data as BatchRow;
  }

  async handoverBatch(
    batchId: string,
    recipientName: string,
    garmentIds: string[],
    dropPointId: string,
    route: string,
  ): Promise<BatchRow> {
    const now = new Date().toISOString();

    // 1. Perbarui status batch menjadi handed_over
    const { data: updatedBatch, error: batchError } = await supabaseAdmin
      .from('batches')
      .update({
        status: 'handed_over',
        recipient_name: recipientName,
        handed_over_at: now,
      })
      .eq('id', batchId)
      .select()
      .single();

    if (batchError) throw batchError;

    // 2. Perbarui status setiap pakaian di dalam batch menjadi handed_over
    if (garmentIds.length > 0) {
      const { error: garmentsError } = await supabaseAdmin
        .from('garments')
        .update({
          status: 'handed_over',
          updated_at: now,
        })
        .in('id', garmentIds);

      if (garmentsError) throw garmentsError;

      // 3. Catat custody event batch_handed_over untuk setiap pakaian (append-only)
      const custodyRecords = garmentIds.map((garmentId) => ({
        garment_id: garmentId,
        event_type: 'batch_handed_over' as const,
        drop_point_id: dropPointId,
        batch_id: batchId,
        metadata: {
          recipient_name: recipientName,
          route,
          handed_over_at: now,
        },
        created_at: now,
      }));

      const { error: custodyError } = await supabaseAdmin
        .from('custody_events')
        .insert(custodyRecords);

      if (custodyError) throw custodyError;
    }

    return updatedBatch as BatchRow;
  }
}

export const collectorRepository = new CollectorRepository();
