import { supabaseAdmin } from '../../apps/api/src/lib/supabase.js';

export async function countZzResidues() {
  // 1. Drop points & batches
  const { data: dpData } = await supabaseAdmin
    .from('drop_points')
    .select('id')
    .like('name', 'zz_test_%');
  const dpIds = (dpData || []).map((d) => d.id);

  let batchIds: string[] = [];
  if (dpIds.length > 0) {
    const { data: batchData } = await supabaseAdmin
      .from('batches')
      .select('id')
      .in('drop_point_id', dpIds);
    batchIds = (batchData || []).map((b) => b.id);
  }

  // 2. Garments & related
  const { data: garmentData } = await supabaseAdmin
    .from('garments')
    .select('id')
    .like('name', 'zz_test_%');
  const garmentIds = (garmentData || []).map((g) => g.id);

  let garmentFibersCount = 0;
  let custodyEventsCount = 0;
  let handoverIntentsCount = 0;
  let batchItemsCount = 0;

  if (garmentIds.length > 0) {
    const [fibersRes, eventsRes, intentsRes] = await Promise.all([
      supabaseAdmin.from('garment_fibers').select('*', { count: 'exact', head: true }).in('garment_id', garmentIds),
      supabaseAdmin.from('custody_events').select('*', { count: 'exact', head: true }).in('garment_id', garmentIds),
      supabaseAdmin.from('handover_intents').select('*', { count: 'exact', head: true }).in('garment_id', garmentIds),
    ]);
    garmentFibersCount = fibersRes.count ?? 0;
    custodyEventsCount = eventsRes.count ?? 0;
    handoverIntentsCount = intentsRes.count ?? 0;
  }

  if (batchIds.length > 0 || garmentIds.length > 0) {
    let q = supabaseAdmin.from('batch_items').select('*', { count: 'exact', head: true });
    if (batchIds.length > 0) {
      q = q.in('batch_id', batchIds);
    }
    const itemsRes = await q;
    batchItemsCount = itemsRes.count ?? 0;
  }

  // 3. Listings & Requests
  const { data: listingData } = await supabaseAdmin
    .from('listings')
    .select('id')
    .like('description', 'zz_test_%');
  const listingIds = (listingData || []).map((l) => l.id);

  let requestsCount = 0;
  if (listingIds.length > 0) {
    const reqRes = await supabaseAdmin
      .from('exchange_requests')
      .select('*', { count: 'exact', head: true })
      .in('listing_id', listingIds);
    requestsCount = reqRes.count ?? 0;
  }

  // 4. Profiles & Auth users
  const profilesRes = await supabaseAdmin
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .like('display_name', 'zz_test_%');

  const { data: usersData } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const authUsersCount = (usersData?.users || []).filter(
    (u) => u.email?.startsWith('zz_test_') || (u.user_metadata?.display_name as string)?.startsWith('zz_test_'),
  ).length;

  return {
    garments: garmentIds.length,
    garment_fibers: garmentFibersCount,
    custody_events: custodyEventsCount,
    drop_points: dpIds.length,
    batches: batchIds.length,
    batch_items: batchItemsCount,
    listings: listingIds.length,
    exchange_requests: requestsCount,
    handover_intents: handoverIntentsCount,
    profiles: profilesRes.count ?? 0,
    auth_users: authUsersCount,
  };
}

async function main() {
  const result = await countZzResidues();
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1]?.endsWith('count-zz-residues.ts')) {
  main().catch(console.error);
}
