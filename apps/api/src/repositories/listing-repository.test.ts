import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listingRepository } from './listing-repository.js';
import { supabaseAdmin } from '../lib/supabase.js';

describe('ListingRepository cache & invalidation (R-208 · T-112)', () => {
  beforeEach(() => {
    listingRepository.clearCache();
    vi.restoreAllMocks();
  });

  const mockDbListing = {
    id: 'listing_test_1',
    garment_id: 'garment_test_1',
    owner_id: 'user_test_1',
    type: 'swap',
    description: 'Test garment for swap',
    city: 'Jakarta',
    status: 'open',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    garment: {
      id: 'garment_test_1',
      name: 'Kaos Katun',
      category: 'top',
      size: 'M',
      fibers: [{ fiber_type: 'cotton', percentage: 100 }],
    },
    owner: {
      display_name: 'Budi Test',
      city: 'Jakarta',
    },
  };

  it('caches findListings results and avoids redundant DB queries within TTL', async () => {
    let callCount = 0;
    const mockQueryBuilder = {
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockImplementation(() => {
        callCount++;
        return Promise.resolve({
          data: [mockDbListing],
          error: null,
          count: 1,
        });
      }),
    };

    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue(mockQueryBuilder),
    } as never);

    // Call 1: Miss -> hits DB
    const res1 = await listingRepository.findListings({ limit: 10 });
    expect(res1.items).toHaveLength(1);
    expect(callCount).toBe(1);

    // Call 2: Hit -> returns cached data, DB not called again
    const res2 = await listingRepository.findListings({ limit: 10 });
    expect(res2.items).toHaveLength(1);
    expect(callCount).toBe(1);
  });

  it('invalidates cache when clearCache is called', async () => {
    let callCount = 0;
    const mockQueryBuilder = {
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockImplementation(() => {
        callCount++;
        return Promise.resolve({
          data: [mockDbListing],
          error: null,
          count: 1,
        });
      }),
    };

    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue(mockQueryBuilder),
    } as never);

    await listingRepository.findListings({ limit: 10 });
    expect(callCount).toBe(1);

    listingRepository.clearCache();

    await listingRepository.findListings({ limit: 10 });
    expect(callCount).toBe(2);
  });

  it('deduplicates concurrent in-flight requests (request coalescing)', async () => {
    let callCount = 0;
    const mockQueryBuilder = {
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockImplementation(async () => {
        callCount++;
        await new Promise((r) => setTimeout(r, 20));
        return {
          data: [mockDbListing],
          error: null,
          count: 1,
        };
      }),
    };

    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue(mockQueryBuilder),
    } as never);

    const [r1, r2, r3] = await Promise.all([
      listingRepository.findListings({ limit: 10 }),
      listingRepository.findListings({ limit: 10 }),
      listingRepository.findListings({ limit: 10 }),
    ]);

    expect(callCount).toBe(1);
    expect(r1.items).toHaveLength(1);
    expect(r2.items).toHaveLength(1);
    expect(r3.items).toHaveLength(1);
  });

  it('proves coalescing can be disabled independently and counts DB queries (B8)', async () => {
    let callCount = 0;
    const mockQueryBuilder = {
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockImplementation(async () => {
        callCount++;
        await new Promise((r) => setTimeout(r, 10));
        return {
          data: [mockDbListing],
          error: null,
          count: 1,
        };
      }),
    };

    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue(mockQueryBuilder),
    } as never);

    listingRepository.setEnableCache(false);
    listingRepository.setEnableCoalescing(false);
    listingRepository.resetQueryCount();

    const [r1, r2, r3] = await Promise.all([
      listingRepository.findListings({ limit: 10 }),
      listingRepository.findListings({ limit: 10 }),
      listingRepository.findListings({ limit: 10 }),
    ]);

    expect(callCount).toBe(3);
    expect(listingRepository.getQueryCount()).toBe(3);
    expect(r1.items).toHaveLength(1);
    expect(r2.items).toHaveLength(1);
    expect(r3.items).toHaveLength(1);

    // Reset flags
    listingRepository.setEnableCache(true);
    listingRepository.setEnableCoalescing(true);
  });

  it('prevents stale-fill race condition via generation counter when clearCache is called while query is in-flight (B8)', async () => {
    let resolveQuery: (val: unknown) => void;
    const queryPromise = new Promise((resolve) => {
      resolveQuery = resolve;
    });

    const mockQueryBuilder = {
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockImplementation(() => queryPromise),
    };

    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue(mockQueryBuilder),
    } as never);

    // Request 1 starts (in-flight)
    const pendingRequest = listingRepository.findListings({ limit: 10 });

    // While request 1 is in-flight, a mutation occurs and clearCache is called!
    listingRepository.clearCache();

    // Now request 1 resolves with older data
    resolveQuery!({
      data: [{ ...mockDbListing, description: 'Stale Old Data' }],
      error: null,
      count: 1,
    });
    await pendingRequest;

    // Verify cache was NOT populated with the stale result
    expect(listingRepository.getCacheSize()).toBe(0);
  });

  it('enforces maxEntries bounded capacity and evicts oldest entry via FIFO', async () => {
    const mockQueryBuilder = {
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue({
        data: [mockDbListing],
        error: null,
        count: 1,
      }),
    };

    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue(mockQueryBuilder),
    } as never);

    // Insert 501 entries (maxEntries is 500)
    for (let i = 0; i < 501; i++) {
      await listingRepository.findListings({ limit: 10, cursor: `cursor_${i + 1}` });
    }

    // Size should be capped at 500
    expect(listingRepository.getCacheSize()).toBe(500);
  });

  describe('expireOldReservations RPC invocation (1b · R-204)', () => {
    it('invokes fn_expire_reservations with p_days and p_limit and maps returned counts', async () => {
      const rpcSpy = vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
        data: [{ expired_count: 8, skipped_count: 3 }],
        error: null,
      } as never);

      const result = await listingRepository.expireOldReservations(14, 100);

      expect(rpcSpy).toHaveBeenCalledWith('fn_expire_reservations', {
        p_days: 14,
        p_limit: 100,
      });
      expect(result).toEqual({ expiredCount: 8, skippedCount: 3 });
    });

    it('defaults to 7 days and 50 limit when called without arguments', async () => {
      const rpcSpy = vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
        data: [{ expired_count: 2, skipped_count: 0 }],
        error: null,
      } as never);

      const result = await listingRepository.expireOldReservations();

      expect(rpcSpy).toHaveBeenCalledWith('fn_expire_reservations', {
        p_days: 7,
        p_limit: 50,
      });
      expect(result).toEqual({ expiredCount: 2, skippedCount: 0 });
    });
  });

  describe('cancelListing RPC invocation (2d · 0010 · R-103)', () => {
    it('invokes fn_cancel_listing with p_listing_id and p_actor', async () => {
      const rpcSpy = vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
        data: null,
        error: null,
      } as never);

      await listingRepository.cancelListing('listing-123', 'owner-456');

      expect(rpcSpy).toHaveBeenCalledWith('fn_cancel_listing', {
        p_listing_id: 'listing-123',
        p_actor: 'owner-456',
      });
    });

    it('maps NOT_FOUND error to 404 AppError', async () => {
      vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
        data: null,
        error: { message: 'NOT_FOUND: listing not found' },
      } as never);

      await expect(
        listingRepository.cancelListing('listing-123', 'owner-456'),
      ).rejects.toMatchObject({
        code: 'NOT_FOUND',
        status: 404,
      });
    });

    it('maps FORBIDDEN error to 403 AppError', async () => {
      vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
        data: null,
        error: { message: 'FORBIDDEN: only owner can cancel listing' },
      } as never);

      await expect(
        listingRepository.cancelListing('listing-123', 'non-owner'),
      ).rejects.toMatchObject({
        code: 'FORBIDDEN',
        status: 403,
      });
    });

    it('maps INVALID_STATE error to 409 AppError', async () => {
      vi.spyOn(supabaseAdmin, 'rpc').mockResolvedValueOnce({
        data: null,
        error: { message: 'INVALID_STATE: listing status must be open to cancel' },
      } as never);

      await expect(
        listingRepository.cancelListing('listing-123', 'owner-456'),
      ).rejects.toMatchObject({
        code: 'INVALID_STATE',
        status: 409,
      });
    });
  });
});
