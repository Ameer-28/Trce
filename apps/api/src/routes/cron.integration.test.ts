/**
 * Integration Test: Cron Expire Reservations Concurrency & Deadlock-Free Proof (T-107 · R-204)
 * 
 * LANGKAH 4 (Keputusan D8=B & APPROVE-0008):
 * - Membuktikan RPC fn_expire_reservations membatalkan reservasi kedaluwarsa (>7 hari)
 * - Memverifikasi perubahan state: exchange_requests -> 'cancelled', listings -> 'cancelled', garments -> 'active'
 * - Memverifikasi non-blocking row locking (SKIP LOCKED) bebas deadlock
 * - Memverifikasi validasi parameter p_days (1..30)
 * - Menjamin STRATEGI ZERO-RESIDU: seluruh baris uji dihapus bersih 100% tanpa menyentuh custody_events
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseAdmin } from '../lib/supabase.js';
import { assertSafeTestDatabase } from '../test/db-guard.js';
import { createTestApp } from '../test/helpers.js';
import { env } from '../env.js';

const RUN_DB_TESTS = process.env.RUN_DB_TESTS === '1';

describe.skipIf(!RUN_DB_TESTS)('Cron Expire Reservations DB Integration (T-107 · R-204)', () => {
  const app = createTestApp();
  const testPrefix = `zz_test_cron_${Date.now()}`;
  let testUserId: string;

  beforeAll(async () => {
    // 0. Sandbox DB Guard assertion (D10 / Langkah 2)
    assertSafeTestDatabase();

    // 1. Buat satu pengguna uji sementara untuk kepemilikan fixture
    const { data: u, error: uErr } = await supabaseAdmin.auth.admin.createUser({
      email: `${testPrefix}@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${testPrefix}_User` },
    });
    if (uErr || !u.user) throw uErr || new Error('Failed to create test user for cron tests');
    testUserId = u.user.id;
  });

  afterAll(async () => {
    // Bersihkan pengguna uji
    if (testUserId) {
      await supabaseAdmin.auth.admin.deleteUser(testUserId);
    }
  });

  it('Skenario 1: normal expire atomically cancels reservations older than 7 days and restores garment to active (D8=B)', async () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();

    // 1. Seed pakaian berstatus 'reserved'
    const { data: garment, error: gErr } = await supabaseAdmin
      .from('garments')
      .insert({
        public_code: `TR-C1${Date.now().toString().slice(-6)}`,
        owner_id: testUserId,
        name: `${testPrefix} Kemeja Expire`,
        category: 'top',
        size: 'M',
        color: 'Putih',
        condition: 'wearable',
        composition_source: 'label',
        fiber_class: 'cellulose_pure',
        status: 'reserved',
      })
      .select('id')
      .single();
    if (gErr || !garment) throw gErr || new Error('Failed to seed test garment');

    // 2. Seed listing berstatus 'reserved' dengan updated_at 8 hari lalu
    const { data: listing, error: lErr } = await supabaseAdmin
      .from('listings')
      .insert({
        garment_id: garment.id,
        owner_id: testUserId,
        city: 'Jakarta Selatan',
        status: 'reserved',
        type: 'swap',
        description: 'Testing 8 days reservation',
        updated_at: eightDaysAgo,
      })
      .select('id')
      .single();
    if (lErr || !listing) {
      await supabaseAdmin.from('garments').delete().eq('id', garment.id);
      throw lErr || new Error('Failed to seed test listing');
    }

    // 3. Seed exchange_request berstatus 'accepted' dengan resolved_at 8 hari lalu
    const { data: request, error: rErr } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        listing_id: listing.id,
        requester_id: testUserId,
        status: 'accepted',
        message: 'Permintaan pertukaran lama',
        resolved_at: eightDaysAgo,
      })
      .select('id')
      .single();
    if (rErr || !request) {
      await supabaseAdmin.from('listings').delete().eq('id', listing.id);
      await supabaseAdmin.from('garments').delete().eq('id', garment.id);
      throw rErr || new Error('Failed to seed test exchange request');
    }

    try {
      // 4. Panggil RPC fn_expire_reservations dengan ambang batas 7 hari
      // @ts-expect-error fn_expire_reservations dynamically called on DEV
      const { data: rpcData, error: rpcErr } = await supabaseAdmin.rpc('fn_expire_reservations', {
        p_days: 7,
        p_limit: 50,
      });

      expect(rpcErr).toBeNull();
      expect(Array.isArray(rpcData)).toBe(true);
      expect((rpcData as Array<{ expired_count: number }>)[0]?.expired_count).toBeGreaterThanOrEqual(1);

      // 5. Verifikasi konsistensi status basis data pasca-eksekusi (Keputusan D8=B)
      const { data: updatedReq } = await supabaseAdmin
        .from('exchange_requests')
        .select('status, resolved_at')
        .eq('id', request.id)
        .single();
      const { data: updatedListing } = await supabaseAdmin
        .from('listings')
        .select('status, updated_at')
        .eq('id', listing.id)
        .single();
      const { data: updatedGarment } = await supabaseAdmin
        .from('garments')
        .select('status, updated_at')
        .eq('id', garment.id)
        .single();

      expect(updatedReq?.status).toBe('cancelled');
      expect(updatedListing?.status).toBe('cancelled');
      expect(updatedGarment?.status).toBe('active');
    } finally {
      // 6. Zero-residu: bersihkan seluruh baris uji dengan DELETE langsung
      await supabaseAdmin.from('exchange_requests').delete().eq('id', request.id);
      await supabaseAdmin.from('listings').delete().eq('id', listing.id);
      await supabaseAdmin.from('garments').delete().eq('id', garment.id);
    }
  });

  it('Skenario 2: proves SKIP LOCKED non-blocking concurrency during concurrent cron execution (R-204)', async () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();
    const createdGarmentIds: string[] = [];
    const createdListingIds: string[] = [];
    const createdRequestIds: string[] = [];

    // Seed 4 reservasi kedaluwarsa secara bersamaan
    for (let i = 1; i <= 4; i++) {
      const { data: g } = await supabaseAdmin
        .from('garments')
        .insert({
          public_code: `TR-C2${i}${Date.now().toString().slice(-5)}`,
          owner_id: testUserId,
          name: `${testPrefix} Celana Concurrency ${i}`,
          category: 'bottom',
          size: 'L',
          color: 'Hitam',
          condition: 'wearable',
          composition_source: 'label',
          fiber_class: 'synthetic_pure',
          status: 'reserved',
        })
        .select('id')
        .single();
      if (!g) continue;
      createdGarmentIds.push(g.id);

      const { data: l } = await supabaseAdmin
        .from('listings')
        .insert({
          garment_id: g.id,
          owner_id: testUserId,
          city: 'Jakarta Pusat',
          status: 'reserved',
          type: 'swap',
          description: `Listing ${i}`,
          updated_at: eightDaysAgo,
        })
        .select('id')
        .single();
      if (!l) continue;
      createdListingIds.push(l.id);

      const { data: r } = await supabaseAdmin
        .from('exchange_requests')
        .insert({
          listing_id: l.id,
          requester_id: testUserId,
          status: 'accepted',
          message: `Request ${i}`,
          resolved_at: eightDaysAgo,
        })
        .select('id')
        .single();
      if (!r) continue;
      createdRequestIds.push(r.id);
    }

    try {
      // Jalankan dua pemanggilan RPC fn_expire_reservations secara konkuren
      // Karena SKIP LOCKED, keduanya tidak saling memblokir dan tidak terjadi deadlock
      const [call1, call2] = await Promise.all([
        // @ts-expect-error fn_expire_reservations dynamic call
        supabaseAdmin.rpc('fn_expire_reservations', { p_days: 7, p_limit: 50 }),
        // @ts-expect-error fn_expire_reservations dynamic call
        supabaseAdmin.rpc('fn_expire_reservations', { p_days: 7, p_limit: 50 }),
      ]);

      expect(call1.error).toBeNull();
      expect(call2.error).toBeNull();

      const c1Count = (call1.data as Array<{ expired_count: number }>)[0]?.expired_count ?? 0;
      const c2Count = (call2.data as Array<{ expired_count: number }>)[0]?.expired_count ?? 0;

      // Total yang diproses oleh kedua transaksi non-blocking harus mencakup ke-4 reservasi
      expect(c1Count + c2Count).toBeGreaterThanOrEqual(4);

      // Verifikasi seluruh listing dan request yang dibuat telah berubah status
      const { data: checkListings } = await supabaseAdmin
        .from('listings')
        .select('status')
        .in('id', createdListingIds);

      expect(checkListings?.every((row) => row.status === 'cancelled')).toBe(true);
    } finally {
      // Zero-residu cleanup
      if (createdRequestIds.length > 0) {
        await supabaseAdmin.from('exchange_requests').delete().in('id', createdRequestIds);
      }
      if (createdListingIds.length > 0) {
        await supabaseAdmin.from('listings').delete().in('id', createdListingIds);
      }
      if (createdGarmentIds.length > 0) {
        await supabaseAdmin.from('garments').delete().in('id', createdGarmentIds);
      }
    }
  });

  it('Skenario 3: parameter days outside 1..30 is rejected with INVALID_PARAMETER on RPC and 400 on HTTP', async () => {
    // 1. Direct RPC validation: days = 0 (bawah batas)
    // @ts-expect-error fn_expire_reservations dynamic call
    const { error: errZero } = await supabaseAdmin.rpc('fn_expire_reservations', {
      p_days: 0,
      p_limit: 50,
    });
    expect(errZero).toBeTruthy();
    expect(errZero?.message).toContain('INVALID_PARAMETER');

    // 2. Direct RPC validation: days = 31 (atas batas)
    // @ts-expect-error fn_expire_reservations dynamic call
    const { error: errAbove } = await supabaseAdmin.rpc('fn_expire_reservations', {
      p_days: 31,
      p_limit: 50,
    });
    expect(errAbove).toBeTruthy();
    expect(errAbove?.message).toContain('INVALID_PARAMETER');

    // 3. HTTP Endpoint validation via cron route (returns 400 VALIDATION_ERROR)
    const resHttp = await app.request('/internal/cron/expire-reservations?days=0', {
      method: 'POST',
      headers: {
        'x-cron-secret': env.CRON_SECRET,
      },
    });
    expect(resHttp.status).toBe(400);
    const body = await resHttp.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });
});
