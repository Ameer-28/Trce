import type { RouteType } from '../../packages/shared/src/enums';
import { OPERATOR_DROP_POINT_ID } from './seed-drop-points.js';

export const DEMO_BATCHES = [
  {
    id: 'ba111111-1111-4111-8111-111111111111',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'recycle_cellulose' as RouteType,
    status: 'open' as const,
    recipient_name: null,
  },
  {
    id: 'ba222222-2222-4222-8222-222222222222',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'recycle_synthetic' as RouteType,
    status: 'open' as const,
    recipient_name: null,
  },
  {
    id: 'ba333333-3333-4333-8333-333333333333',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'downcycle_blend' as RouteType,
    status: 'open' as const,
    recipient_name: null,
  },
  {
    id: 'ba444444-4444-4444-8444-444444444444',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'manual_sort' as RouteType,
    status: 'sealed' as const,
    recipient_name: 'PT Sinergi Daur Serat Cikarang',
  },
  {
    id: 'ba555555-5555-4555-8555-555555555555',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'recycle_cellulose' as RouteType,
    status: 'sealed' as const,
    recipient_name: 'PT Serat Hijau Nusantara Majalaya',
  },
  {
    id: 'ba666666-6666-4666-8666-666666666666',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'recycle_synthetic' as RouteType,
    status: 'sealed' as const,
    recipient_name: 'PT Polimer Sirkular Jababeka',
  },
  {
    id: 'ba777777-7777-4777-8777-777777777777',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'recycle_cellulose' as RouteType,
    status: 'handed_over' as const,
    recipient_name: 'PT Tenun Ulang Indonesia Karawang',
  },
  {
    id: 'ba888888-8888-4888-8888-888888888888',
    drop_point_id: OPERATOR_DROP_POINT_ID,
    route: 'downcycle_blend' as RouteType,
    status: 'handed_over' as const,
    recipient_name: 'CV Panel Akustik Tekstil Bandung',
  },
];

export function generateBatchesSQL(collectorUserId: string): string {
  const sqlLines: string[] = [];
  sqlLines.push('\n-- 3. Batches di Titik Kumpul Bank Sampah Berkah Hijau');

  for (const b of DEMO_BATCHES) {
    const sealedAt =
      b.status === 'sealed' || b.status === 'handed_over' ? "now() - interval '3 days'" : 'NULL';
    const handedOverAt = b.status === 'handed_over' ? "now() - interval '1 day'" : 'NULL';
    sqlLines.push(`
INSERT INTO public.batches (id, drop_point_id, route, status, recipient_name, sealed_at, handed_over_at, created_by, created_at)
VALUES (
  '${b.id}',
  '${b.drop_point_id}',
  '${b.route}',
  '${b.status}',
  ${b.recipient_name ? `'${b.recipient_name}'` : 'NULL'},
  ${sealedAt},
  ${handedOverAt},
  '${collectorUserId}',
  now() - interval '4 days'
) ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  recipient_name = EXCLUDED.recipient_name,
  sealed_at = EXCLUDED.sealed_at,
  handed_over_at = EXCLUDED.handed_over_at;
`);
  }

  return sqlLines.join('\n');
}
