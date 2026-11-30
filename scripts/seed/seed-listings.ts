import { createHash } from 'node:crypto';
import type { SeedGarment } from './seed-garments.js';
import { OPERATOR_DROP_POINT_ID, SECOND_DROP_POINT_ID } from './seed-drop-points.js';

// Active Exchange Requests (pending, accepted, completed, declined) across Rina & Budi
export const DEMO_EXCHANGE_REQUEST = {
  id: 'ee111111-1111-4111-8111-111111111111',
  listing_id: 'f0100000-0000-4000-8000-000000000001',
  requester_email: 'budi@trce.demo',
  message:
    'Halo Rina, saya ada kemeja flannel katun yang cocok untuk barter. Bisa janjian di Senopati?',
  status: 'pending' as const,
};

export const EXTRA_EXCHANGE_REQUESTS = [
  {
    id: 'ee222222-2222-4222-8222-222222222222',
    listing_id: 'f0700000-0000-4000-8000-000000000001',
    requester_email: 'budi@trce.demo',
    message: 'Tunik linen ini pas ukurannya, saya ajukan tukar akhir pekan ini di Tebet Eco Park.',
    status: 'accepted' as const,
  },
  {
    id: 'ee333333-3333-4333-8333-333333333333',
    listing_id: 'f0700000-0000-4000-8000-000000000002',
    requester_email: 'budi@trce.demo',
    message: 'Terima kasih banyak kak Rina atas donasi kemeja flanelnya, sudah saya terima baik.',
    status: 'completed' as const,
  },
  {
    id: 'ee444444-4444-4444-8444-444444444444',
    listing_id: 'f0700000-0000-4000-8000-000000000003',
    requester_email: 'consumer@trce.demo',
    message: 'Halo Budi, boleh tukar cardigan viskosa ini dengan kemeja linen putih saya ukuran M?',
    status: 'pending' as const,
  },
  {
    id: 'ee555555-5555-4555-8555-555555555555',
    listing_id: 'f0600000-0000-4000-8000-000000000016',
    requester_email: 'consumer@trce.demo',
    message: 'Apakah celana chino ini muat untuk pinggang 30?',
    status: 'declined' as const,
  },
];

// Handover Intents for Collector Intake Testing
export const DEMO_HANDOVER_TOKEN = '742918';
export const DEMO_PEPPER = 'sample_handover_pepper_secret_min_32_chars';
export const DEMO_TOKEN_HASH = createHash('sha256')
  .update(`${DEMO_HANDOVER_TOKEN}:${DEMO_PEPPER}`)
  .digest('hex');

export const EXTRA_HANDOVER_INTENTS = [
  {
    id: 'cc222222-2222-4222-8222-222222222222',
    garment_id: 'e0700000-0000-4000-8000-000000000021',
    owner_email: 'consumer@trce.demo',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    drop_point_name: '[Sampel] Bank Sampah Induk Berkah Hijau',
    token: '385192',
  },
  {
    id: 'cc333333-3333-4333-8333-333333333333',
    garment_id: 'e0700000-0000-4000-8000-000000000022',
    owner_email: 'budi@trce.demo',
    drop_point_id: SECOND_DROP_POINT_ID,
    drop_point_name: '[Sampel] Drop Box Tekstil Tebet Eco Park',
    token: '619405',
  },
];

function hashHandoverToken(token: string): string {
  const pepper = process.env.HANDOVER_TOKEN_PEPPER || DEMO_PEPPER;
  return createHash('sha256').update(`${token}:${pepper}`).digest('hex');
}

export function generateListingsSQL(
  garments: SeedGarment[],
  emailToUserId: Map<string, string>,
): string {
  const sqlLines: string[] = [];
  sqlLines.push('\n-- 5. Listings & Exchange Requests');

  for (const g of garments) {
    if (!g.listing) continue;
    const ownerId = emailToUserId.get(g.owner_email);
    const listingOwnerId =
      g.listing.status === 'completed'
        ? (emailToUserId.get('consumer@trce.demo') ?? ownerId)
        : ownerId;

    sqlLines.push(`
INSERT INTO public.listings (
  id, garment_id, owner_id, type, description, city, status, created_at, updated_at
) VALUES (
  '${g.listing.id}',
  '${g.id}',
  '${listingOwnerId}',
  '${g.listing.type}',
  '${g.listing.description.replace(/'/g, "''")}',
  '${g.listing.city}',
  '${g.listing.status}',
  now() - interval '3 days',
  now()
) ON CONFLICT (id) DO UPDATE SET
  owner_id = EXCLUDED.owner_id,
  status = EXCLUDED.status,
  description = EXCLUDED.description;

INSERT INTO public.custody_events (
  garment_id, event_type, actor_id, metadata, created_at
)
SELECT
  '${g.id}',
  'listed',
  '${listingOwnerId}',
  jsonb_build_object('listing_id', '${g.listing.id}', 'type', '${g.listing.type}'),
  now() - interval '3 days'
WHERE NOT EXISTS (
  SELECT 1 FROM public.custody_events
  WHERE garment_id = '${g.id}' AND event_type = 'listed'
);
`);

    if (g.listing.status === 'completed' && g.id === 'e0700000-0000-4000-8000-000000000007') {
      sqlLines.push(`
INSERT INTO public.custody_events (
  garment_id, event_type, actor_id, from_owner_id, to_owner_id, metadata, created_at
)
SELECT
  '${g.id}',
  'transferred',
  '${listingOwnerId}',
  '${listingOwnerId}',
  '${ownerId}',
  jsonb_build_object('listing_id', '${g.listing.id}', 'request_id', 'ee333333-3333-4333-8333-333333333333'),
  now() - interval '12 hours'
WHERE NOT EXISTS (
  SELECT 1 FROM public.custody_events
  WHERE garment_id = '${g.id}' AND event_type = 'transferred'
);
`);
    }
  }

  for (const req of [DEMO_EXCHANGE_REQUEST, ...EXTRA_EXCHANGE_REQUESTS]) {
    const resolvedAt = req.status === 'pending' ? 'NULL' : "now() - interval '12 hours'";
    sqlLines.push(`
INSERT INTO public.exchange_requests (
  id, listing_id, requester_id, message, status, created_at, resolved_at
) VALUES (
  '${req.id}',
  '${req.listing_id}',
  '${emailToUserId.get(req.requester_email)}',
  '${req.message.replace(/'/g, "''")}',
  '${req.status}',
  now() - interval '1 day',
  ${resolvedAt}
) ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  resolved_at = EXCLUDED.resolved_at;
`);
  }

  const intents = [
    {
      id: 'cc111111-1111-4111-8111-111111111111',
      garment_id: 'e0400000-0000-4000-8000-000000000028',
      owner_email: 'consumer@trce.demo',
      drop_point_id: OPERATOR_DROP_POINT_ID,
      drop_point_name: '[Sampel] Bank Sampah Induk Berkah Hijau',
      token: DEMO_HANDOVER_TOKEN,
    },
    ...EXTRA_HANDOVER_INTENTS,
  ];

  sqlLines.push('\n-- 6. Handover Intents untuk Demonstrasi Serah-Terima');
  for (const intent of intents) {
    const tokenHash = hashHandoverToken(intent.token);
    sqlLines.push(`
INSERT INTO public.handover_intents (
  id, garment_id, owner_id, drop_point_id, token_hash, attempts, expires_at, created_at
) VALUES (
  '${intent.id}',
  '${intent.garment_id}',
  '${emailToUserId.get(intent.owner_email)}',
  '${intent.drop_point_id}',
  '${tokenHash}',
  0,
  now() + interval '30 days',
  now()
) ON CONFLICT (garment_id) WHERE used_at IS NULL DO UPDATE SET
  drop_point_id = EXCLUDED.drop_point_id,
  token_hash = EXCLUDED.token_hash,
  expires_at = EXCLUDED.expires_at,
  attempts = 0;

INSERT INTO public.custody_events (
  garment_id, event_type, actor_id, drop_point_id, metadata, created_at
)
SELECT
  '${intent.garment_id}',
  'handover_initiated',
  '${emailToUserId.get(intent.owner_email)}',
  '${intent.drop_point_id}',
  jsonb_build_object('drop_point_name', '${intent.drop_point_name.replace(/'/g, "''")}'),
  now()
WHERE NOT EXISTS (
  SELECT 1 FROM public.custody_events
  WHERE garment_id = '${intent.garment_id}' AND event_type = 'handover_initiated'
);
`);
  }

  return sqlLines.join('\n');
}
