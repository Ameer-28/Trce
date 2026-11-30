import { supabaseAdmin } from '../lib/supabase.js';
import { withRpcRetry } from '../lib/rpc-retry.js';
import { listingRepository } from './listing-repository.js';
import type {
  CompositionSource,
  Database,
  FiberClass,
  FiberItem,
  GarmentQueryInput,
  Json,
} from '@trce/shared';

export type GarmentRow = Database['public']['Tables']['garments']['Row'];
export type GarmentFiberRow = Database['public']['Tables']['garment_fibers']['Row'];
export type CustodyEventRow = Database['public']['Tables']['custody_events']['Row'];

export interface GarmentWithFibers extends GarmentRow {
  fibers: GarmentFiberRow[];
}

export interface GarmentDetail extends GarmentWithFibers {
  custody_events: CustodyEventRow[];
}

export type CreateGarmentRpcPayload = {
  [key: string]: Json | undefined;
  public_code: string;
  name: string;
  category: Database['public']['Enums']['garment_category'];
  size: string | null;
  color: string | null;
  condition: Database['public']['Enums']['garment_condition'];
  composition_source: Database['public']['Enums']['composition_source'];
  fiber_class: Database['public']['Enums']['fiber_class'];
  note: string | null;
  fibers: Array<{
    fiber_type: Database['public']['Enums']['fiber_type'];
    percentage: number;
  }>;
};

export class GarmentRepository {
  async existsByPublicCode(publicCode: string): Promise<boolean> {
    const { data, error } = await supabaseAdmin
      .from('garments')
      .select('id')
      .eq('public_code', publicCode)
      .maybeSingle();

    if (error) {
      throw error;
    }
    return !!data;
  }

  async create(ownerId: string, payload: CreateGarmentRpcPayload): Promise<GarmentRow> {
    return withRpcRetry('fn_create_garment', async () => {
      const { data, error } = await supabaseAdmin.rpc('fn_create_garment', {
        p_owner: ownerId,
        p_payload: payload,
      });

      if (error) {
        throw error;
      }
      return data as GarmentRow;
    });
  }

  async findByOwner(
    ownerId: string,
    query: GarmentQueryInput,
  ): Promise<{ items: GarmentWithFibers[]; total: number }> {
    let q = supabaseAdmin
      .from('garments')
      .select('*, fibers:garment_fibers(*)', { count: 'exact' })
      .eq('owner_id', ownerId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (query.status) {
      q = q.eq('status', query.status);
    }

    if (query.search && query.search.trim().length > 0) {
      q = q.ilike('name', `%${query.search.trim()}%`);
    }

    const limit = query.limit || 20;
    q = q.limit(limit);

    const { data, error, count } = await q;

    if (error) {
      throw error;
    }

    const items = (data || []).map((row) => ({
      ...row,
      fibers: (row.fibers as GarmentFiberRow[]) || [],
    }));

    return {
      items,
      total: count ?? items.length,
    };
  }

  async findById(id: string): Promise<GarmentDetail | null> {
    const { data, error } = await supabaseAdmin
      .from('garments')
      .select('*, fibers:garment_fibers(*), custody_events(*)')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) return null;

    // Sort custody_events chronologically
    const sortedEvents = ((data.custody_events as CustodyEventRow[]) || []).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

    return {
      ...data,
      fibers: (data.fibers as GarmentFiberRow[]) || [],
      custody_events: sortedEvents,
    };
  }

  async findByPublicCode(publicCode: string): Promise<
    | (GarmentDetail & {
        active_listing?: {
          id: string;
          type: 'swap' | 'donate';
          city: string;
          description: string | null;
          status: string;
        } | null;
      })
    | null
  > {
    const { data, error } = await supabaseAdmin
      .from('garments')
      .select(
        '*, fibers:garment_fibers(*), custody_events(*), listings(id, type, city, description, status)',
      )
      .eq('public_code', publicCode)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) return null;

    const sortedEvents = ((data.custody_events as CustodyEventRow[]) || []).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

    const rawListings = Array.isArray(data.listings)
      ? (data.listings as Array<{
          id: string;
          type: 'swap' | 'donate';
          city: string;
          description: string | null;
          status: string;
        }>)
      : [];
    const activeListing =
      rawListings.find((item) => item.status === 'open') ??
      rawListings.find((item) => item.status === 'reserved');

    return {
      ...data,
      fibers: (data.fibers as GarmentFiberRow[]) || [],
      custody_events: sortedEvents,
      active_listing: activeListing
        ? {
            id: activeListing.id,
            type: activeListing.type,
            city: activeListing.city,
            description: activeListing.description ?? null,
            status: activeListing.status,
          }
        : null,
    };
  }

  async updateBasic(
    id: string,
    updates: Partial<{
      name: string;
      category: Database['public']['Enums']['garment_category'];
      size: string | null;
      color: string | null;
      condition: Database['public']['Enums']['garment_condition'];
      note: string | null;
    }>,
  ): Promise<GarmentRow> {
    listingRepository.clearCache();
    const { data, error } = await supabaseAdmin
      .from('garments')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw error;
    }
    return data;
  }

  async updateComposition(
    id: string,
    actorId: string,
    source: CompositionSource,
    fiberClass: FiberClass,
    fibers: readonly FiberItem[],
  ): Promise<void> {
    listingRepository.clearCache();
    // 1. Update status garments (reset verified status and recalculate fiber_class)
    const { error: updateError } = await supabaseAdmin
      .from('garments')
      .update({
        composition_source: source,
        fiber_class: fiberClass,
        verified_at: null,
        verified_by: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) throw updateError;

    // 2. Hapus serat lama
    const { error: deleteFibersError } = await supabaseAdmin
      .from('garment_fibers')
      .delete()
      .eq('garment_id', id);

    if (deleteFibersError) throw deleteFibersError;

    // 3. Masukkan serat baru jika ada
    if (fibers.length > 0) {
      const fiberInserts = fibers.map((f) => ({
        garment_id: id,
        fiber_type: f.fiber_type,
        percentage: f.percentage,
      }));

      const { error: insertFibersError } = await supabaseAdmin
        .from('garment_fibers')
        .insert(fiberInserts);

      if (insertFibersError) throw insertFibersError;
    }

    // 4. Catat event custody
    const { error: eventError } = await supabaseAdmin.from('custody_events').insert({
      garment_id: id,
      event_type: 'composition_updated',
      actor_id: actorId,
      metadata: {
        new_source: source,
        new_fiber_class: fiberClass,
        fibers_count: fibers.length,
      },
    });

    if (eventError) throw eventError;
  }

  async softDelete(id: string): Promise<void> {
    listingRepository.clearCache();
    const { error } = await supabaseAdmin
      .from('garments')
      .update({
        deleted_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;
  }

  async updatePhotos(
    id: string,
    paths: { photo_path?: string | null; label_photo_path?: string | null },
  ): Promise<void> {
    listingRepository.clearCache();
    const { error } = await supabaseAdmin
      .from('garments')
      .update({
        ...paths,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;
  }

  async uploadPhotoToStorage(path: string, buffer: Buffer, contentType: string): Promise<void> {
    const { error } = await supabaseAdmin.storage.from('garment-photos').upload(path, buffer, {
      contentType,
      upsert: true,
    });

    if (error) throw error;
  }

  async createSignedPhotoUrl(path: string, expiresIn = 3600): Promise<string | null> {
    const { data, error } = await supabaseAdmin.storage
      .from('garment-photos')
      .createSignedUrl(path, expiresIn);

    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  }
}

export const garmentRepository = new GarmentRepository();
