import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseAdmin } from '../lib/supabase.js';
import { assertSafeTestDatabase } from '../test/db-guard.js';

const RUN_DB_TESTS = process.env.RUN_DB_TESTS === '1';

describe.skipIf(!RUN_DB_TESTS)('R-205: Comprehensive DEV Database RPC & Trigger Integration Tests (T-012)', () => {
  const ts = Date.now().toString().slice(-6);
  const testPrefix = `zz_test_r205_${ts}`;

  let testUserId1: string;
  let testUserId2: string;
  let testCollectorId: string;
  let testDropPointId: string;

  const createdGarmentIds: string[] = [];
  const createdListingIds: string[] = [];
  const createdBatchIds: string[] = [];

  beforeAll(async () => {
    // 0. Sandbox DB Guard assertion (D10 / Langkah 2)
    assertSafeTestDatabase();

    // 1. Create temporary users
    const { data: u1, error: e1 } = await supabaseAdmin.auth.admin.createUser({
      email: `${testPrefix}_u1@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${testPrefix}_User1` },
    });
    if (e1 || !u1.user) throw e1 || new Error('Failed to create test user 1');
    testUserId1 = u1.user.id;

    const { data: u2, error: e2 } = await supabaseAdmin.auth.admin.createUser({
      email: `${testPrefix}_u2@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${testPrefix}_User2` },
    });
    if (e2 || !u2.user) throw e2 || new Error('Failed to create test user 2');
    testUserId2 = u2.user.id;

    const { data: uCol, error: eCol } = await supabaseAdmin.auth.admin.createUser({
      email: `${testPrefix}_col@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${testPrefix}_Collector` },
    });
    if (eCol || !uCol.user) throw eCol || new Error('Failed to create test collector');
    testCollectorId = uCol.user.id;

    // Set role to collector for testCollectorId
    await supabaseAdmin
      .from('profiles')
      .update({ role: 'collector' })
      .eq('id', testCollectorId);

    // 2. Create a test drop point operated by testCollectorId
    const { data: dp, error: dpErr } = await supabaseAdmin
      .from('drop_points')
      .insert({
        name: `${testPrefix}_DropPoint`,
        type: 'bank_sampah',
        address: 'Jl. Uji Integrasi No. 1',
        city: 'Jakarta Selatan',
        latitude: -6.2,
        longitude: 106.8,
        accepted_routes: ['recycle_cellulose', 'reuse'],
        operator_id: testCollectorId,
        is_active: true,
      })
      .select('id')
      .single();
    if (dpErr || !dp) throw dpErr || new Error('Failed to create test drop point');
    testDropPointId = dp.id;
  });

  afterAll(async () => {
    // Cleanup batches & items
    for (const bId of createdBatchIds) {
      await supabaseAdmin.from('batch_items').delete().eq('batch_id', bId);
      await supabaseAdmin.from('batches').delete().eq('id', bId);
    }

    // Cleanup listings & exchange requests
    for (const lId of createdListingIds) {
      await supabaseAdmin.from('exchange_requests').delete().eq('listing_id', lId);
      await supabaseAdmin.from('listings').delete().eq('id', lId);
    }

    // Cleanup handover intents, custody events, fibers, garments
    for (const gId of createdGarmentIds) {
      await supabaseAdmin.from('handover_intents').delete().eq('garment_id', gId);
      await supabaseAdmin.from('custody_events').delete().eq('garment_id', gId);
      await supabaseAdmin.from('garment_fibers').delete().eq('garment_id', gId);
      await supabaseAdmin.from('garments').delete().eq('id', gId);
    }

    // Cleanup drop point and any auto-created batches
    if (testDropPointId) {
      const { data: batches } = await supabaseAdmin.from('batches').select('id').eq('drop_point_id', testDropPointId);
      if (batches) {
        for (const b of batches) {
          await supabaseAdmin.from('batch_items').delete().eq('batch_id', b.id);
        }
        await supabaseAdmin.from('batches').delete().eq('drop_point_id', testDropPointId);
      }
      await supabaseAdmin.from('drop_points').delete().eq('id', testDropPointId);
    }

    // Cleanup users
    if (testUserId1) await supabaseAdmin.auth.admin.deleteUser(testUserId1);
    if (testUserId2) await supabaseAdmin.auth.admin.deleteUser(testUserId2);
    if (testCollectorId) await supabaseAdmin.auth.admin.deleteUser(testCollectorId);
  });

  it('atomically creates garment, fibers, and initial custody event via fn_create_garment (T-012)', async () => {
    const publicCode = `TR-${testPrefix.slice(-6).toUpperCase()}01`;
    const { data: garment, error } = await supabaseAdmin.rpc('fn_create_garment', {
      p_owner: testUserId1,
      p_payload: {
        public_code: publicCode,
        name: `${testPrefix} Kemeja Katun Murni`,
        category: 'top',
        size: 'L',
        color: 'Putih',
        condition: 'wearable',
        composition_source: 'label',
        fiber_class: 'cellulose_pure',
        note: 'Kemeja kantor rapi',
        fibers: [{ fiber_type: 'cotton', percentage: 100 }],
      },
    });

    expect(error).toBeNull();
    expect(garment).toBeDefined();
    const gId = (garment as { id: string }).id;
    createdGarmentIds.push(gId);

    // Verify fibers were inserted
    const { data: fibers } = await supabaseAdmin
      .from('garment_fibers')
      .select('*')
      .eq('garment_id', gId);
    expect(fibers).toHaveLength(1);
    expect(fibers?.[0]?.fiber_type).toBe('cotton');
    expect(fibers?.[0]?.percentage).toBe(100);

    // Verify custody event 'created' was logged
    const { data: events } = await supabaseAdmin
      .from('custody_events')
      .select('*')
      .eq('garment_id', gId);
    expect(events).toHaveLength(1);
    expect(events?.[0]?.event_type).toBe('created');
    expect(events?.[0]?.actor_id).toBe(testUserId1);
  });

  it('rolls back completely when fiber sum does not equal 100% via assert_fiber_sum trigger', async () => {
    const publicCode = `TR-${testPrefix.slice(-6).toUpperCase()}02`;
    const { error } = await supabaseAdmin.rpc('fn_create_garment', {
      p_owner: testUserId1,
      p_payload: {
        public_code: publicCode,
        name: `${testPrefix} Kemeja Gagal`,
        category: 'top',
        size: 'M',
        color: 'Merah',
        condition: 'wearable',
        composition_source: 'label',
        fiber_class: 'blend',
        note: null,
        fibers: [
          { fiber_type: 'cotton', percentage: 60 },
          { fiber_type: 'polyester', percentage: 20 }, // Total = 80% (must fail)
        ],
      },
    });

    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/must sum to 100/i);

    // Prove garment was rolled back and does not exist in DB
    const { data: rolledBack } = await supabaseAdmin
      .from('garments')
      .select('id')
      .eq('public_code', publicCode)
      .maybeSingle();
    expect(rolledBack).toBeNull();
  });

  it('enforces append-only immutability on custody_events via fn_block_mutation trigger', async () => {
    // Ambil event custody yang sudah ada
    const { data: events } = await supabaseAdmin
      .from('custody_events')
      .select('id')
      .limit(1);

    expect(events && events.length > 0).toBe(true);
    const eventId = events?.[0]?.id;
    if (!eventId) throw new Error('Event ID not found');

    // Coba UPDATE -> Harus dilempar exception oleh trigger
    const { error: updateError } = await supabaseAdmin
      .from('custody_events')
      .update({ actor_id: testUserId2 })
      .eq('id', eventId);
    expect(updateError).not.toBeNull();
    expect(updateError?.message).toMatch(/append-only/i);

    // Coba DELETE -> Harus dilempar exception oleh trigger
    const { error: deleteError } = await supabaseAdmin
      .from('custody_events')
      .delete()
      .eq('id', eventId);
    expect(deleteError).not.toBeNull();
    expect(deleteError?.message).toMatch(/append-only/i);
  });

  it('executes fn_complete_transfer atomically and logs transferred event (0003)', async () => {
    // 1. Create a garment
    const publicCode = `TR-${testPrefix.slice(-6).toUpperCase()}03`;
    const { data: garment } = await supabaseAdmin.rpc('fn_create_garment', {
      p_owner: testUserId1,
      p_payload: {
        public_code: publicCode,
        name: `${testPrefix} Jaket Transfer`,
        category: 'outerwear',
        size: 'XL',
        color: 'Hitam',
        condition: 'wearable',
        composition_source: 'label',
        fiber_class: 'cellulose_pure',
        fibers: [{ fiber_type: 'cotton', percentage: 100 }],
      },
    });
    const gId = (garment as { id: string }).id;
    createdGarmentIds.push(gId);

    // 2. Create listing & accepted request
    const { data: listing } = await supabaseAdmin
      .from('listings')
      .insert({
        garment_id: gId,
        owner_id: testUserId1,
        type: 'swap',
        description: `${testPrefix} Tukar jaket`,
        city: 'Jakarta Selatan',
        status: 'reserved',
      })
      .select('id')
      .single();
    createdListingIds.push(listing!.id);

    const { data: req } = await supabaseAdmin
      .from('exchange_requests')
      .insert({
        listing_id: listing!.id,
        requester_id: testUserId2,
        status: 'accepted',
        message: 'Saya ambil ya',
      })
      .select('id')
      .single();

    // 3. Call fn_complete_transfer by actor (testUserId2 - requester)
    const { data: transferred, error } = await supabaseAdmin.rpc('fn_complete_transfer', {
      p_request_id: req!.id,
      p_actor: testUserId2,
    });

    expect(error).toBeNull();
    expect(transferred).toBeDefined();

    // Verify garment owner transferred to testUserId2
    const { data: updatedGarment } = await supabaseAdmin
      .from('garments')
      .select('owner_id, status')
      .eq('id', gId)
      .single();
    expect(updatedGarment?.owner_id).toBe(testUserId2);
    expect(updatedGarment?.status).toBe('active');

    // Verify listing is completed
    const { data: updatedListing } = await supabaseAdmin
      .from('listings')
      .select('status')
      .eq('id', listing!.id)
      .single();
    expect(updatedListing?.status).toBe('completed');
  });

  it('executes fn_drop_off atomically when collector receives garment (0003)', async () => {
    // 1. Create a garment
    const publicCode = `TR-${testPrefix.slice(-6).toUpperCase()}04`;
    const { data: garment } = await supabaseAdmin.rpc('fn_create_garment', {
      p_owner: testUserId1,
      p_payload: {
        public_code: publicCode,
        name: `${testPrefix} Baju Setor`,
        category: 'top',
        size: 'S',
        color: 'Hijau',
        condition: 'wearable',
        composition_source: 'label',
        fiber_class: 'cellulose_pure',
        fibers: [{ fiber_type: 'cotton', percentage: 100 }],
      },
    });
    const gId = (garment as { id: string }).id;
    createdGarmentIds.push(gId);

    // 2. Create handover intent
    const { data: intent } = await supabaseAdmin
      .from('handover_intents')
      .insert({
        garment_id: gId,
        owner_id: testUserId1,
        drop_point_id: testDropPointId,
        token_hash: 'dummy_hash_for_integration_test',
        expires_at: new Date(Date.now() + 86400000).toISOString(),
      })
      .select('id')
      .single();

    // 3. Collector executes fn_drop_off
    const { data: dropped, error } = await supabaseAdmin.rpc('fn_drop_off', {
      p_garment_id: gId,
      p_drop_point_id: testDropPointId,
      p_collector: testCollectorId,
      p_route: 'recycle_cellulose',
      p_verified: {
        condition_matches: true,
        material_matches: true,
        verified_route: 'recycle_cellulose',
      },
    });

    expect(error).toBeNull();
    expect(dropped).toBeDefined();

    // Verify garment status is at_drop_point
    const { data: updatedGarment } = await supabaseAdmin
      .from('garments')
      .select('status')
      .eq('id', gId)
      .single();
    expect(updatedGarment?.status).toBe('at_drop_point');

    // Verify handover intent used_at is populated
    const { data: updatedIntent } = await supabaseAdmin
      .from('handover_intents')
      .select('used_at')
      .eq('id', intent!.id)
      .single();
    expect(updatedIntent?.used_at).not.toBeNull();
  });

  it('enforces unique index uq_open_batch (only one open batch per drop point & route)', async () => {
    // fn_drop_off pada tes sebelumnya telah membuat open batch untuk route 'recycle_cellulose'
    // Mencoba membuat open batch kedua untuk drop point dan route yang sama harus memicu unique_violation
    const { error } = await supabaseAdmin
      .from('batches')
      .insert({
        drop_point_id: testDropPointId,
        route: 'recycle_cellulose',
        status: 'open',
        created_by: testCollectorId,
      })
      .select('id')
      .single();

    expect(error).not.toBeNull();
    expect(error?.code).toBe('23505'); // uq_open_batch violation
  });
});
