import {
  type RouteType,
} from '@trce/shared';
import { supabaseAdmin } from '../lib/supabase.js';
import type { DropPointRow } from './drop-point-repository.js';
import type { GarmentFiberRow, GarmentRow } from './garment-repository.js';
import type { BatchRow } from './collector-repository.js';

export interface RecyclerBatchItemWithGarment {
  batch_id: string;
  garment_id: string;
  added_at: string;
  garment: GarmentRow & {
    fibers: GarmentFiberRow[];
  };
}

export interface RecyclerBatchDetailRow extends BatchRow {
  drop_point: DropPointRow;
  items: RecyclerBatchItemWithGarment[];
}

export interface RecyclerBatchSummaryRow extends BatchRow {
  drop_point: {
    id: string;
    name: string;
    city: string;
    address: string | null;
    contact: string | null;
  };
  total_items?: number;
}

export class RecyclerRepository {
  async findOperatorDropPointIds(collectorId: string): Promise<string[]> {
    const { data, error } = await supabaseAdmin
      .from('drop_points')
      .select('id')
      .eq('operator_id', collectorId);

    if (error) throw error;
    return (data || []).map((row) => row.id);
  }

  async findRecyclerBatches(options: {
    recipient?: string;
    route?: RouteType;
    status?: 'sealed' | 'handed_over';
    limit?: number;
    dropPointIds?: string[];
  }): Promise<RecyclerBatchSummaryRow[]> {
    // Jika filter dropPointIds diberikan dan kosong (misal collector belum punya titik kumpul), langsung kembalikan kosong (D7=A)
    if (options.dropPointIds !== undefined && options.dropPointIds.length === 0) {
      return [];
    }

    let query = supabaseAdmin
      .from('batches')
      .select('*, drop_point:drop_points(id, name, city, address), items:batch_items(count)')
      .order('created_at', { ascending: false });

    if (options.dropPointIds && options.dropPointIds.length > 0) {
      query = query.in('drop_point_id', options.dropPointIds);
    }

    if (options.status) {
      query = query.eq('status', options.status);
    } else {
      query = query.in('status', ['sealed', 'handed_over']);
    }

    if (options.recipient) {
      query = query.ilike('recipient_name', `%${options.recipient}%`);
    }

    if (options.route) {
      query = query.eq('route', options.route);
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
        drop_point: row.drop_point as RecyclerBatchSummaryRow['drop_point'],
        total_items: itemsCount,
      };
    }) as RecyclerBatchSummaryRow[];
  }

  async findRecyclerBatchById(
    batchId: string,
    allowedDropPointIds?: string[],
  ): Promise<RecyclerBatchDetailRow | null> {
    const { data, error } = await supabaseAdmin
      .from('batches')
      .select('*, drop_point:drop_points(*), items:batch_items(*, garment:garments(*, fibers:garment_fibers(*)))')
      .eq('id', batchId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    // Only allow viewing sealed or handed_over batches in recycler portal
    if (data.status !== 'sealed' && data.status !== 'handed_over') {
      return null;
    }

    // Pembatasan D7=A: Jika allowedDropPointIds diberikan (role collector), pastikan batch berasal dari titik kumpul miliknya
    if (allowedDropPointIds !== undefined && !allowedDropPointIds.includes(data.drop_point_id)) {
      return null;
    }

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
    } as RecyclerBatchDetailRow;
  }
}

export const recyclerRepository = new RecyclerRepository();
