import { supabaseAdmin } from '../lib/supabase.js';
import { AppError } from '../lib/errors.js';
import { withRpcRetry } from '../lib/rpc-retry.js';
import type { CreateListingInput, Database, ListingQueryInput } from '@trce/shared';

export type ListingRow = Database['public']['Tables']['listings']['Row'];
export type ExchangeRequestRow = Database['public']['Tables']['exchange_requests']['Row'];
export type GarmentRow = Database['public']['Tables']['garments']['Row'];
export type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export interface ListingWithGarment extends ListingRow {
  garment: GarmentRow & {
    fibers: Database['public']['Tables']['garment_fibers']['Row'][];
    photo_url?: string | null;
  };
  owner: {
    display_name: string;
    city: string | null;
  };
}

export interface MyListingRequest extends ExchangeRequestRow {
  requester: {
    id: string;
    display_name: string;
    city: string | null;
  };
}

export interface MyListingItem extends ListingWithGarment {
  requests: MyListingRequest[];
}

export interface ExchangeRequestWithDetails extends ExchangeRequestRow {
  requester: {
    id: string;
    display_name: string;
    city: string | null;
  };
  listing?: ListingRow & {
    garment: GarmentRow;
  };
}

export class ListingRepository {
  private cache = new Map<
    string,
    { data: { items: ListingWithGarment[]; total: number }; expiresAt: number }
  >();
  private inFlight = new Map<string, Promise<{ items: ListingWithGarment[]; total: number }>>();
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

  async createListing(ownerId: string, data: CreateListingInput): Promise<ListingRow> {
    this.clearCache();
    // 1. Insert ke tabel listings
    const { data: listing, error: listingError } = await supabaseAdmin
      .from('listings')
      .insert({
        garment_id: data.garment_id,
        owner_id: ownerId,
        type: data.type,
        description: data.description ?? null,
        city: data.city,
        status: 'open',
      })
      .select()
      .single();

    if (listingError) throw listingError;

    // 2. Update status pakaian menjadi 'listed'
    const { error: garmentError } = await supabaseAdmin
      .from('garments')
      .update({
        status: 'listed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', data.garment_id);

    if (garmentError) throw garmentError;

    // 3. Catat custody event 'listed'
    const { error: eventError } = await supabaseAdmin.from('custody_events').insert({
      garment_id: data.garment_id,
      event_type: 'listed',
      actor_id: ownerId,
      from_owner_id: ownerId,
      metadata: {
        listing_id: listing.id,
        listing_type: data.type,
        city: data.city,
      },
    });

    if (eventError) throw eventError;

    return listing;
  }

  async findListings(
    query: ListingQueryInput,
  ): Promise<{ items: ListingWithGarment[]; total: number }> {
    const flightKey = JSON.stringify(query);

    if (this.enableCache && this.ttlMs > 0) {
      const cached = this.cache.get(flightKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.data;
      }
    }

    if (this.enableCoalescing) {
      const running = this.inFlight.get(flightKey);
      if (running) {
        return running;
      }
    }

    const currentGeneration = this.cacheGeneration;

    const fetchPromise = (async () => {
      try {
        this.queryCount++;
        let q = supabaseAdmin
          .from('listings')
          .select(
            '*, garment:garments!inner(*, fibers:garment_fibers(*)), owner:profiles!inner(display_name, city)',
            { count: 'exact' },
          )
          .eq('status', query.status || 'open')
          .order('created_at', { ascending: false });

        if (query.type) {
          q = q.eq('type', query.type);
        }

        if (query.city && query.city.trim().length > 0) {
          q = q.ilike('city', `%${query.city.trim()}%`);
        }

        if (query.category) {
          q = q.eq('garment.category', query.category);
        }

        if (query.size && query.size.trim().length > 0) {
          q = q.eq('garment.size', query.size.trim());
        }

        if (query.fiber_family) {
          const familyMap = {
            cellulose: 'cellulose_pure',
            synthetic: 'synthetic_pure',
            other: 'other_pure',
            blend: 'blend',
          } as const;
          const targetClass = familyMap[query.fiber_family];
          if (targetClass) {
            q = q.eq('garment.fiber_class', targetClass);
          }
        }

        const limit = query.limit || 20;
        q = q.limit(limit);

        const { data, error, count } = await q;

        if (error) throw error;

        const items = (data || []).map((row) => ({
          ...row,
          garment: {
            ...(row.garment as GarmentRow),
            fibers:
              (row.garment as { fibers?: Database['public']['Tables']['garment_fibers']['Row'][] })
                .fibers || [],
          },
          owner: row.owner as { display_name: string; city: string | null },
        }));

        const result = {
          items,
          total: count ?? items.length,
        };

        // Cegah stale-fill race condition: hanya tulis ke cache bila tidak ada clearCache() selama query berjalan
        if (this.enableCache && this.ttlMs > 0 && currentGeneration === this.cacheGeneration) {
          if (this.cache.size >= this.maxEntries) {
            const oldestKey = this.cache.keys().next().value;
            if (oldestKey) this.cache.delete(oldestKey);
          }
          this.cache.set(flightKey, {
            data: result,
            expiresAt: Date.now() + this.ttlMs,
          });
        }

        return result;
      } finally {
        if (this.enableCoalescing) {
          this.inFlight.delete(flightKey);
        }
      }
    })();

    if (this.enableCoalescing) {
      this.inFlight.set(flightKey, fetchPromise);
    }
    return fetchPromise;
  }

  async findListingById(id: string): Promise<ListingWithGarment | null> {
    const { data, error } = await supabaseAdmin
      .from('listings')
      .select(
        '*, garment:garments(*, fibers:garment_fibers(*)), owner:profiles(display_name, city)',
      )
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      ...data,
      garment: {
        ...(data.garment as GarmentRow),
        fibers:
          (data.garment as { fibers?: Database['public']['Tables']['garment_fibers']['Row'][] })
            .fibers || [],
      },
      owner: data.owner as { display_name: string; city: string | null },
    };
  }

  async findListingsByOwner(ownerId: string): Promise<MyListingItem[]> {
    const { data, error } = await supabaseAdmin
      .from('listings')
      .select(
        '*, garment:garments(*, fibers:garment_fibers(*)), owner:profiles!inner(display_name, city), requests:exchange_requests(*, requester:profiles!inner(id, display_name, city))',
      )
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((row) => {
      const garmentObj = row.garment as GarmentRow & {
        fibers?: Database['public']['Tables']['garment_fibers']['Row'][];
      };
      const requestsArr = ((row.requests as MyListingRequest[] | null) ?? [])
        .slice()
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      return {
        ...row,
        garment: {
          ...garmentObj,
          fibers: garmentObj.fibers || [],
        },
        owner: row.owner as { display_name: string; city: string | null },
        requests: requestsArr,
      };
    });
  }

  async cancelListing(
    id: string,
    actorIdOrGarmentId: string,
    optionalActorId?: string,
  ): Promise<void> {
    this.clearCache();
    const actorId = optionalActorId || actorIdOrGarmentId;

    return withRpcRetry('fn_cancel_listing', async () => {
      // @ts-expect-error fn_cancel_listing RPC will be reflected in db.types.ts after migration 0010 is generated (T-106)
      const { error } = await supabaseAdmin.rpc('fn_cancel_listing', {
        p_listing_id: id,
        p_actor: actorId,
      });

      if (!error) {
        return;
      }

      const msg = error.message || '';
      const code = (error as { code?: string }).code || '';

      if (
        code === '40P01' ||
        code === '40001' ||
        msg.includes('deadlock') ||
        msg.includes('could not serialize')
      ) {
        throw error;
      }

      if (msg.includes('NOT_FOUND')) {
        throw new AppError('NOT_FOUND', 404, msg.replace(/^.*NOT_FOUND:\s*/, ''));
      }
      if (msg.includes('FORBIDDEN')) {
        throw new AppError('FORBIDDEN', 403, msg.replace(/^.*FORBIDDEN:\s*/, ''));
      }
      if (msg.includes('INVALID_STATE')) {
        throw new AppError('INVALID_STATE', 409, msg.replace(/^.*INVALID_STATE:\s*/, ''));
      }

      throw error;
    });
  }

  async createExchangeRequest(
    listingId: string,
    requesterId: string,
    message?: string | null,
  ): Promise<ExchangeRequestRow> {
    const { data, error } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        listing_id: listingId,
        requester_id: requesterId,
        message: message ?? null,
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async findExchangeRequestsByListing(listingId: string): Promise<ExchangeRequestWithDetails[]> {
    const { data, error } = await supabaseAdmin
      .from('exchange_requests')
      .select('*, requester:profiles!inner(id, display_name, city)')
      .eq('listing_id', listingId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((row) => ({
      ...row,
      requester: row.requester as { id: string; display_name: string; city: string | null },
    }));
  }

  async findExchangeRequestsByRequester(
    requesterId: string,
  ): Promise<ExchangeRequestWithDetails[]> {
    const { data, error } = await supabaseAdmin
      .from('exchange_requests')
      .select(
        '*, requester:profiles!inner(id, display_name, city), listing:listings!inner(*, garment:garments!inner(*))',
      )
      .eq('requester_id', requesterId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((row) => ({
      ...row,
      requester: row.requester as { id: string; display_name: string; city: string | null },
      listing: row.listing as ListingRow & { garment: GarmentRow },
    }));
  }

  async findExchangeRequestById(requestId: string): Promise<ExchangeRequestWithDetails | null> {
    const { data, error } = await supabaseAdmin
      .from('exchange_requests')
      .select(
        '*, requester:profiles!inner(id, display_name, city), listing:listings!inner(*, garment:garments!inner(*))',
      )
      .eq('id', requestId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      ...data,
      requester: data.requester as { id: string; display_name: string; city: string | null },
      listing: data.listing as ListingRow & { garment: GarmentRow },
    };
  }

  async acceptExchangeRequest(requestId: string, actorId: string): Promise<void> {
    this.clearCache();

    await withRpcRetry('fn_accept_request', async () => {
      // @ts-expect-error fn_accept_request RPC will be reflected in db.types.ts after migration 0009 is applied (R-103)
      const { error } = await supabaseAdmin.rpc('fn_accept_request', {
        p_request_id: requestId,
        p_actor: actorId,
      });

      if (!error) {
        return;
      }

      const msg = error.message || '';
      const code = (error as { code?: string }).code || '';

      const isTransientDbConflict =
        code === '40P01' ||
        code === '40001' ||
        msg.includes('40P01') ||
        msg.includes('40001') ||
        msg.toLowerCase().includes('deadlock');

      if (isTransientDbConflict) {
        throw error;
      }

      if (msg.includes('NOT_FOUND')) {
        throw new AppError('NOT_FOUND', 404, msg.replace(/^.*NOT_FOUND:\s*/, ''));
      }
      if (msg.includes('FORBIDDEN')) {
        throw new AppError('FORBIDDEN', 403, msg.replace(/^.*FORBIDDEN:\s*/, ''));
      }
      if (msg.includes('INVALID_STATE')) {
        throw new AppError(
          'INVALID_STATE',
          409,
          'Pakaian atau permintaan sudah tidak dalam status yang valid untuk diterima',
        );
      }
      throw error;
    });
  }

  async declineExchangeRequest(requestId: string): Promise<void> {
    this.clearCache();
    const { data, error } = await supabaseAdmin
      .from('exchange_requests')
      .update({
        status: 'declined',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', requestId)
      .eq('status', 'pending')
      .select('id');

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new AppError(
        'INVALID_STATE',
        409,
        'Permintaan pertukaran sudah tidak berstatus pending (konflik status).',
      );
    }
  }

  async cancelExchangeRequest(requestId: string): Promise<void> {
    this.clearCache();
    const { data, error } = await supabaseAdmin
      .from('exchange_requests')
      .update({
        status: 'cancelled',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', requestId)
      .eq('status', 'pending')
      .select('id');

    if (error) throw error;
    if (!data || data.length === 0) {
      throw new AppError(
        'INVALID_STATE',
        409,
        'Permintaan pertukaran sudah tidak berstatus pending (konflik status).',
      );
    }
  }

  async completeTransfer(requestId: string, actorId: string): Promise<GarmentRow> {
    this.clearCache();
    return withRpcRetry('fn_complete_transfer', async () => {
      const { data, error } = await supabaseAdmin.rpc('fn_complete_transfer', {
        p_request_id: requestId,
        p_actor: actorId,
      });

      if (error) {
        const msg = error.message || '';
        const code = (error as { code?: string }).code || '';

        const isTransientDbConflict =
          code === '40P01' ||
          code === '40001' ||
          msg.includes('40P01') ||
          msg.includes('40001') ||
          msg.toLowerCase().includes('deadlock');

        if (isTransientDbConflict) {
          throw error;
        }

        if (msg.includes('not found') || msg.includes('NOT_FOUND')) {
          throw new AppError('NOT_FOUND', 404, msg.replace(/^.*NOT_FOUND:\s*/, ''));
        }
        if (msg.includes('only requester') || msg.includes('FORBIDDEN')) {
          throw new AppError('FORBIDDEN', 403, msg.replace(/^.*FORBIDDEN:\s*/, ''));
        }
        if (msg.includes('must be accepted') || msg.includes('INVALID_STATE')) {
          throw new AppError('INVALID_STATE', 409, msg.replace(/^.*INVALID_STATE:\s*/, ''));
        }
        throw error;
      }
      return data as GarmentRow;
    });
  }

  async expireOldReservations(
    olderThanDays = 7,
    limit = 50,
  ): Promise<{ expiredCount: number; skippedCount: number }> {
    this.clearCache();
    return withRpcRetry('fn_expire_reservations', async () => {
      // @ts-expect-error fn_expire_reservations RPC will be reflected in db.types.ts after migration 0008 is generated (T-105)
      const { data, error } = await supabaseAdmin.rpc('fn_expire_reservations', {
        p_days: olderThanDays,
        p_limit: limit,
      });

      if (error) {
        const msg = error.message || '';
        const code = (error as { code?: string }).code || '';
        if (
          code === '40P01' ||
          code === '40001' ||
          msg.includes('deadlock') ||
          msg.includes('could not serialize')
        ) {
          throw error;
        }
        if (msg.includes('INVALID_PARAMETER')) {
          throw new AppError('VALIDATION_ERROR', 400, msg.replace(/^.*INVALID_PARAMETER:\s*/, ''));
        }
        throw error;
      }

      if (Array.isArray(data) && data.length > 0) {
        const first = data[0] as Record<string, unknown> | undefined;
        return {
          expiredCount: typeof first?.expired_count === 'number' ? first.expired_count : 0,
          skippedCount: typeof first?.skipped_count === 'number' ? first.skipped_count : 0,
        };
      }
      return { expiredCount: 0, skippedCount: 0 };
    });
  }
}

export const listingRepository = new ListingRepository();
