import { supabaseAdmin } from '../../apps/api/src/lib/supabase.js';
import { assertSafeTestDatabase } from '../../apps/api/src/test/db-guard.js';

interface ResultTally {
  success: number;
  invalid_state: number;
  deadlock_40P01: number;
  lock_not_available_55P03: number;
  other_errors: { code?: string; message?: string }[];
  state_consistency_failures: number;
}

async function main() {
  assertSafeTestDatabase();
  console.log('='.repeat(75));
  console.log('LANGKAH 3c: DIRECT RPC STRESS TEST PASCA-PENERAPAN 0009');
  console.log('Target: 100 iterasi, 3 concurrent accept per iterasi pada 1 listing');
  console.log('Ekspektasi: 100 sukses, 200 INVALID_STATE, 0 deadlock, 0 other');
  console.log('='.repeat(75));

  const runId = Date.now().toString().slice(-6);
  const prefix = `zz_test_r103post_${runId}`;

  // 1. Setup 4 persistent test users (1 owner + 3 requesters)
  const users: string[] = [];
  for (const role of ['owner', 'req1', 'req2', 'req3']) {
    const { data: u, error } = await supabaseAdmin.auth.admin.createUser({
      email: `${prefix}_${role}@trce.demo`,
      password: 'TestPassword123!',
      email_confirm: true,
      user_metadata: { display_name: `${prefix}_${role}` },
    });
    if (error || !u.user) throw error || new Error(`Failed to create ${role}`);
    users.push(u.user.id);
  }
  const [ownerId, req1Id, req2Id, req3Id] = users as [string, string, string, string];

  const tally: ResultTally = {
    success: 0,
    invalid_state: 0,
    deadlock_40P01: 0,
    lock_not_available_55P03: 0,
    other_errors: [],
    state_consistency_failures: 0,
  };

  const ITERATIONS = 100;
  console.log(`Menjalankan ${ITERATIONS} iterasi pengujian konkurensi langsung ke RPC DEV 0009...`);

  try {
    for (let i = 1; i <= ITERATIONS; i++) {
      const codeSuffix = `${runId}${i.toString().padStart(4, '0')}`.slice(-8).toUpperCase();
      // 1. Insert garment
      const { data: g, error: gErr } = await supabaseAdmin
        .from('garments')
        .insert({
          public_code: `TR-${codeSuffix}`,
          owner_id: ownerId,
          name: `${prefix}_Garment_${i}`,
          category: 'top',
          size: 'M',
          color: 'Putih',
          condition: 'wearable',
          composition_source: 'label',
          fiber_class: 'cellulose_pure',
          status: 'listed',
        })
        .select('id')
        .single();
      if (gErr || !g) throw gErr || new Error(`Failed to insert garment ${i}`);

      // 2. Insert listing
      const { data: l, error: lErr } = await supabaseAdmin
        .from('listings')
        .insert({
          garment_id: g.id,
          owner_id: ownerId,
          city: 'Jakarta Pusat',
          type: 'swap',
          status: 'open',
        })
        .select('id')
        .single();
      if (lErr || !l) throw lErr || new Error(`Failed to insert listing ${i}`);

      // 3. Insert 3 exchange requests
      const { data: reqs, error: rErr } = await supabaseAdmin
        .from('exchange_requests')
        .insert([
          { listing_id: l.id, requester_id: req1Id, message: 'Req 1', status: 'pending' },
          { listing_id: l.id, requester_id: req2Id, message: 'Req 2', status: 'pending' },
          { listing_id: l.id, requester_id: req3Id, message: 'Req 3', status: 'pending' },
        ])
        .select('id');
      if (rErr || !reqs || reqs.length !== 3) throw rErr || new Error(`Failed to insert requests ${i}`);

      const requestIds = reqs.map((r) => r.id);

      // 4. Fire 3 concurrent accepts directly to RPC
      const results = await Promise.allSettled(
        requestIds.map((reqId) =>
          // @ts-expect-error dynamic RPC call
          supabaseAdmin.rpc('fn_accept_request', {
            p_request_id: reqId,
            p_actor: ownerId,
          }),
        ),
      );

      // 5. Audit results
      for (const res of results) {
        if (res.status === 'fulfilled') {
          const { data, error } = res.value;
          if (!error && data) {
            tally.success++;
          } else if (error) {
            const code = error.code;
            const msg = error.message || '';
            if (code === '40P01' || msg.includes('deadlock')) {
              tally.deadlock_40P01++;
            } else if (code === '55P03') {
              tally.lock_not_available_55P03++;
            } else if (msg.includes('INVALID_STATE')) {
              tally.invalid_state++;
            } else {
              tally.other_errors.push({ code, message: msg });
            }
          }
        } else {
          tally.other_errors.push({ message: String(res.reason) });
        }
      }

      // 6. Verify final state consistency
      const { data: finalListing } = await supabaseAdmin.from('listings').select('status').eq('id', l.id).single();
      const { data: finalGarment } = await supabaseAdmin.from('garments').select('status').eq('id', g.id).single();
      const { data: finalReqs } = await supabaseAdmin.from('exchange_requests').select('id, status').eq('listing_id', l.id);

      const acceptedReqs = (finalReqs || []).filter((r) => r.status === 'accepted');
      const declinedReqs = (finalReqs || []).filter((r) => r.status === 'declined');

      if (
        finalListing?.status !== 'reserved' ||
        finalGarment?.status !== 'reserved' ||
        acceptedReqs.length !== 1 ||
        declinedReqs.length !== 2
      ) {
        tally.state_consistency_failures++;
      }

      // Cleanup fixtures for this iteration
      await supabaseAdmin.from('exchange_requests').delete().eq('listing_id', l.id);
      await supabaseAdmin.from('listings').delete().eq('id', l.id);
      await supabaseAdmin.from('garments').delete().eq('id', g.id);

      if (i % 25 === 0) {
        console.log(`  Progres: ${i}/${ITERATIONS} iterasi selesai... (Deadlock 40P01: ${tally.deadlock_40P01}, State Failures: ${tally.state_consistency_failures})`);
      }
    }
  } finally {
    // Cleanup users
    for (const uid of users) {
      await supabaseAdmin.auth.admin.deleteUser(uid);
    }
  }

  console.log('='.repeat(75));
  console.log('HASIL AKHIR PENERAPAN 0009:');
  console.log('='.repeat(75));
  console.log(JSON.stringify(tally, null, 2));
  console.log(`Total calls: ${ITERATIONS * 3}`);
  console.log(`Success (100 expected): ${tally.success}`);
  console.log(`Invalid State (200 expected): ${tally.invalid_state}`);
  console.log(`Deadlock 40P01 (0 expected): ${tally.deadlock_40P01}`);
  console.log(`Lock Not Available 55P03 (0 expected): ${tally.lock_not_available_55P03}`);
  console.log(`Other Errors (0 expected): ${tally.other_errors.length}`);
  console.log(`State Consistency Failures (0 expected): ${tally.state_consistency_failures}`);
}

main().catch(console.error);
