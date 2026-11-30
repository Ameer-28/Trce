import { apiClient } from '@/lib/api-client';
import type { UserCircularityResult } from '@trce/shared';

export async function fetchMyCircularity(): Promise<UserCircularityResult> {
  const res = await apiClient<{ data: UserCircularityResult }>('/v1/me/circularity');
  return res.data;
}
