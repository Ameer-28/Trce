// Bank Sampah Induk Berkah Hijau (Managed by Pak Dedi)
export const OPERATOR_DROP_POINT_ID = '570474cd-24e2-4dbb-a176-567b2c57668f';
// Drop Box Tekstil Tebet Eco Park (Also assigned to Pak Dedi)
export const SECOND_DROP_POINT_ID = 'c7fa089d-34a7-49e5-afa2-f802c9a48d0c';

export function generateDropPointsOperatorSQL(collectorUserId: string): string {
  return `
-- 2. Drop Points Operator Assignment & Full Route Support for Primary Bank Sampah
UPDATE public.drop_points
SET operator_id = '${collectorUserId}', updated_at = now()
WHERE id IN ('${OPERATOR_DROP_POINT_ID}', '${SECOND_DROP_POINT_ID}');

UPDATE public.drop_points
SET accepted_routes = ARRAY['reuse', 'repair', 'recycle_cellulose', 'recycle_synthetic', 'downcycle_blend', 'manual_sort']::public.route_type[],
    updated_at = now()
WHERE id = '${OPERATOR_DROP_POINT_ID}';
`;
}
