import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseAdmin } from '../lib/supabase.js';
import { bearer, createTestApp } from '../test/helpers.js';
import { assertSafeTestDatabase } from '../test/db-guard.js';

const RUN_DB_TESTS = process.env.RUN_DB_TESTS === '1';

describe.skipIf(!RUN_DB_TESTS)('R-103: Atomic fn_accept_request Concurrency Integration Test', () => {
  const app = createTestApp();
  const testPrefix = `zz_test_${Date.now()}`;

  let mockOwnerId: string;
  let mockReq1Id: string;
  let mockReq2Id: string;

  let garmentId: string;
  let listingId: string;
  let requestId1: string;
  let requestId2: string;

  beforeAll(async () => {
    // 0. Sandbox DB Guard assertion (D10 / Langkah 2)
    assertSafeTestDatabase();

    // 1. Create temporary test users in auth.users (trigger on_auth_user_created populates profiles)
    const { data: uOwner, error: e1 } = await supabaseAdmin.auth.admin.createUser({
      email: `${testPrefix}_owner@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${testPrefix}_Owner` },
    });
    if (e1 || !uOwner.user) throw e1 || new Error('Failed to create test owner');
    mockOwnerId = uOwner.user.id;

    const { data: uReq1, error: e2 } = await supabaseAdmin.auth.admin.createUser({
      email: `${testPrefix}_req1@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${testPrefix}_Req1` },
    });
    if (e2 || !uReq1.user) throw e2 || new Error('Failed to create test requester 1');
    mockReq1Id = uReq1.user.id;

    const { data: uReq2, error: e3 } = await supabaseAdmin.auth.admin.createUser({
      email: `${testPrefix}_req2@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${testPrefix}_Req2` },
    });
    if (e3 || !uReq2.user) throw e3 || new Error('Failed to create test requester 2');
    mockReq2Id = uReq2.user.id;

    // 2. Create test garment
    const { data: garment, error: gErr } = await supabaseAdmin
      .from('garments')
      .insert({
        public_code: `TR-${testPrefix.slice(-8).toUpperCase()}`,
        owner_id: mockOwnerId,
        name: `${testPrefix} Kemeja`,
        category: 'top',
        size: 'M',
        color: 'Biru',
        condition: 'wearable',
        composition_source: 'label',
        fiber_class: 'cellulose_pure',
        status: 'listed',
      })
      .select('id')
      .single();

    if (gErr || !garment) throw gErr || new Error('Failed to seed garment');
    garmentId = garment.id;

    // 3. Create test listing
    const { data: listing, error: lErr } = await supabaseAdmin
      .from('listings')
      .insert({
        garment_id: garmentId,
        owner_id: mockOwnerId,
        city: 'Jakarta Selatan',
        status: 'open',
        type: 'swap',
        description: `${testPrefix} Listing`,
      })
      .select('id')
      .single();

    if (lErr || !listing) throw lErr || new Error('Failed to seed listing');
    listingId = listing.id;

    // 4. Create 2 concurrent pending requests for this listing
    const { data: req1, error: r1Err } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        listing_id: listingId,
        requester_id: mockReq1Id,
        status: 'pending',
        message: 'Tukar dengan jaket saya',
      })
      .select('id')
      .single();
    if (r1Err || !req1) throw r1Err;
    requestId1 = req1.id;

    const { data: req2, error: r2Err } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        listing_id: listingId,
        requester_id: mockReq2Id,
        status: 'pending',
        message: 'Saya mau donasi ini',
      })
      .select('id')
      .single();
    if (r2Err || !req2) throw r2Err;
    requestId2 = req2.id;
  });

  afterAll(async () => {
    // Cleanup temporary zz_test_ data
    if (requestId1) await supabaseAdmin.from('exchange_requests').delete().eq('id', requestId1);
    if (requestId2) await supabaseAdmin.from('exchange_requests').delete().eq('id', requestId2);
    if (listingId) await supabaseAdmin.from('listings').delete().eq('id', listingId);
    if (garmentId) await supabaseAdmin.from('garments').delete().eq('id', garmentId);
    if (mockOwnerId) await supabaseAdmin.auth.admin.deleteUser(mockOwnerId);
    if (mockReq1Id) await supabaseAdmin.auth.admin.deleteUser(mockReq1Id);
    if (mockReq2Id) await supabaseAdmin.auth.admin.deleteUser(mockReq2Id);
  });

  it('atomically accepts exactly one request when two accept requests fire concurrently', async () => {
    const ownerToken = bearer('consumer', mockOwnerId);

    // Fire two concurrent accept requests
    const [res1, res2] = await Promise.all([
      app.request(`/v1/exchange-requests/${requestId1}/respond`, {
        method: 'POST',
        headers: {
          Authorization: ownerToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'accept' }),
      }),
      app.request(`/v1/exchange-requests/${requestId2}/respond`, {
        method: 'POST',
        headers: {
          Authorization: ownerToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'accept' }),
      }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    // Exactly one must succeed (200) and the other must be rejected (409 CONFLICT per RFC 9110 §15.5.10)
    expect(statuses).toEqual([200, 409]);

    // Verify database state integrity
    const { data: dbReq1 } = await supabaseAdmin
      .from('exchange_requests')
      .select('status')
      .eq('id', requestId1)
      .single();
    const { data: dbReq2 } = await supabaseAdmin
      .from('exchange_requests')
      .select('status')
      .eq('id', requestId2)
      .single();
    const { data: dbListing } = await supabaseAdmin
      .from('listings')
      .select('status')
      .eq('id', listingId)
      .single();
    const { data: dbGarment } = await supabaseAdmin
      .from('garments')
      .select('status')
      .eq('id', garmentId)
      .single();

    const reqStatuses = [dbReq1?.status, dbReq2?.status].sort();
    expect(reqStatuses).toEqual(['accepted', 'declined']);
    expect(dbListing?.status).toBe('reserved');
    expect(dbGarment?.status).toBe('reserved');
  });

  it('rejects decline after request has already been accepted (409 Conflict) (B3)', async () => {
    const ownerToken = bearer('consumer', mockOwnerId);
    const { data: dbReq } = await supabaseAdmin
      .from('exchange_requests')
      .select('id, status')
      .in('id', [requestId1, requestId2])
      .eq('status', 'accepted')
      .single();

    expect(dbReq).toBeTruthy();
    if (!dbReq) return;

    const res = await app.request(`/v1/exchange-requests/${dbReq.id}/respond`, {
      method: 'POST',
      headers: {
        Authorization: ownerToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'decline' }),
    });

    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error.code).toBe('INVALID_STATE');
  });

  it('handles concurrent accept vs decline on the same pending request (B3)', async () => {
    const ownerToken = bearer('consumer', mockOwnerId);

    // 1. Create a fresh garment, listing, and pending request
    const { data: g2 } = await supabaseAdmin
      .from('garments')
      .insert({
        public_code: `TR-${testPrefix.slice(-7).toUpperCase()}X`,
        owner_id: mockOwnerId,
        name: `${testPrefix} Celana`,
        category: 'bottom',
        size: 'L',
        color: 'Hitam',
        condition: 'wearable',
        composition_source: 'label',
        fiber_class: 'synthetic_pure',
        status: 'listed',
      })
      .select('id')
      .single();
    if (!g2) throw new Error('Failed to seed second garment');

    const { data: l2 } = await supabaseAdmin
      .from('listings')
      .insert({
        garment_id: g2.id,
        owner_id: mockOwnerId,
        city: 'Jakarta Selatan',
        status: 'open',
        type: 'swap',
        description: `${testPrefix} Listing 2`,
      })
      .select('id')
      .single();
    if (!l2) throw new Error('Failed to seed second listing');

    const { data: r3 } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        listing_id: l2.id,
        requester_id: mockReq1Id,
        status: 'pending',
        message: 'Tukar celana',
      })
      .select('id')
      .single();
    if (!r3) throw new Error('Failed to seed third request');

    try {
      // 2. Fire concurrent accept vs decline on the exact same requestId
      const [resAccept, resDecline] = await Promise.all([
        app.request(`/v1/exchange-requests/${r3.id}/respond`, {
          method: 'POST',
          headers: {
            Authorization: ownerToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action: 'accept' }),
        }),
        app.request(`/v1/exchange-requests/${r3.id}/respond`, {
          method: 'POST',
          headers: {
            Authorization: ownerToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action: 'decline' }),
        }),
      ]);

      const statuses = [resAccept.status, resDecline.status].sort();
      // Exactly one must succeed (200), the other must be rejected (409 CONFLICT)
      expect(statuses[0]).toBe(200);
      expect(statuses[1]).toBe(409);

      // Check database consistency
      const { data: finalReq } = await supabaseAdmin
        .from('exchange_requests')
        .select('status')
        .eq('id', r3.id)
        .single();

      expect(['accepted', 'declined']).toContain(finalReq?.status);
    } finally {
      // Cleanup
      await supabaseAdmin.from('exchange_requests').delete().eq('id', r3.id);
      await supabaseAdmin.from('listings').delete().eq('id', l2.id);
      await supabaseAdmin.from('garments').delete().eq('id', g2.id);
    }
  });

  it('stress test: 30 iterations of concurrent accept vs accept on two requests of a fresh listing (C2)', async () => {
    const ownerToken = bearer('consumer', mockOwnerId);
    const summary = {
      total_planned: 30,
      iterations_completed: 0,
      status_200: 0,
      status_400: 0,
      status_409: 0,
      status_5xx: 0,
      deadlock_40P01: 0,
      other: 0,
    };

    for (let i = 1; i <= 30; i++) {
      const iterPrefix = `zz_test_stress_${Date.now()}_${i}`;
      // 1. Seed garment
      const { data: g } = await supabaseAdmin
        .from('garments')
        .insert({
          public_code: `TR-STRESS${i.toString().padStart(2, '0')}`,
          owner_id: mockOwnerId,
          name: `${iterPrefix} Kemeja`,
          category: 'top',
          size: 'M',
          color: 'Hitam',
          condition: 'wearable',
          composition_source: 'label',
          fiber_class: 'cellulose_pure',
          status: 'listed',
        })
        .select('id')
        .single();
      if (!g) continue;

      // 2. Seed listing
      const { data: l } = await supabaseAdmin
        .from('listings')
        .insert({
          garment_id: g.id,
          owner_id: mockOwnerId,
          city: 'Jakarta Pusat',
          status: 'open',
          type: 'swap',
          description: `${iterPrefix} Listing`,
        })
        .select('id')
        .single();
      if (!l) {
        await supabaseAdmin.from('garments').delete().eq('id', g.id);
        continue;
      }

      // 3. Seed request 1 & request 2
      const { data: rA } = await supabaseAdmin
        .from('exchange_requests')
        .insert({
          listing_id: l.id,
          requester_id: mockReq1Id,
          status: 'pending',
          message: 'Permintaan A',
        })
        .select('id')
        .single();

      const { data: rB } = await supabaseAdmin
        .from('exchange_requests')
        .insert({
          listing_id: l.id,
          requester_id: mockReq2Id,
          status: 'pending',
          message: 'Permintaan B',
        })
        .select('id')
        .single();

      if (!rA || !rB) {
        if (rA) await supabaseAdmin.from('exchange_requests').delete().eq('id', rA.id);
        if (rB) await supabaseAdmin.from('exchange_requests').delete().eq('id', rB.id);
        await supabaseAdmin.from('listings').delete().eq('id', l.id);
        await supabaseAdmin.from('garments').delete().eq('id', g.id);
        continue;
      }

      try {
        const [settledA, settledB] = await Promise.allSettled([
          app.request(`/v1/exchange-requests/${rA.id}/respond`, {
            method: 'POST',
            headers: {
              Authorization: ownerToken,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ action: 'accept' }),
          }),
          app.request(`/v1/exchange-requests/${rB.id}/respond`, {
            method: 'POST',
            headers: {
              Authorization: ownerToken,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ action: 'accept' }),
          }),
        ]);

        summary.iterations_completed++;

        for (const settled of [settledA, settledB]) {
          if (settled.status === 'fulfilled') {
            const res = settled.value;
            if (res.status === 200) summary.status_200++;
            else if (res.status === 400) summary.status_400++;
            else if (res.status === 409) summary.status_409++;
            else if (res.status >= 500) {
              summary.status_5xx++;
              const body = await res.json().catch(() => null);
              if (JSON.stringify(body).includes('40P01') || JSON.stringify(body).includes('deadlock')) {
                summary.deadlock_40P01++;
              }
            } else {
              summary.other++;
            }
          } else {
            // Promise rejected (e.g. unhandled deadlock error bubbling up)
            summary.status_5xx++;
            const errStr = String(settled.reason);
            if (errStr.includes('40P01') || errStr.includes('deadlock')) {
              summary.deadlock_40P01++;
            }
          }
        }
      } finally {
        // Cleanup per iteration
        await supabaseAdmin.from('exchange_requests').delete().in('id', [rA.id, rB.id]);
        await supabaseAdmin.from('listings').delete().eq('id', l.id);
        await supabaseAdmin.from('garments').delete().eq('id', g.id);
      }
    }

    console.log('[STRESS TEST 30 ITERATIONS SUMMARY]:', JSON.stringify(summary, null, 2));
    expect(summary.iterations_completed).toBe(30);
    expect(summary.status_200).toBeGreaterThan(0);
  }, 180000);
});
