import { apiClient } from '@/lib/api-client';
import { env } from '@/lib/env';
import type {
  RecyclerBatchDetail,
  RecyclerBatchSummaryItem,
  RecyclerManifestQueryInput,
} from '@trce/shared';

export type { RecyclerBatchDetail, RecyclerBatchSummaryItem };

export async function fetchRecyclerManifests(
  query?: RecyclerManifestQueryInput,
): Promise<RecyclerBatchSummaryItem[]> {
  const searchParams = new URLSearchParams();
  if (query?.recipient) searchParams.set('recipient', query.recipient);
  if (query?.route) searchParams.set('route', query.route);
  if (query?.status) searchParams.set('status', query.status);
  if (query?.limit) searchParams.set('limit', String(query.limit));

  const qs = searchParams.toString();
  const res = await apiClient<{ data: RecyclerBatchSummaryItem[] }>(
    `/v1/recycler/manifests${qs ? `?${qs}` : ''}`,
  );
  return res.data;
}

export async function fetchRecyclerManifestDetail(id: string): Promise<RecyclerBatchDetail> {
  const res = await apiClient<{ data: RecyclerBatchDetail }>(`/v1/recycler/manifests/${id}`);
  return res.data;
}

export function getRecyclerManifestCsvUrl(id: string): string {
  return `${env.NEXT_PUBLIC_API_URL}/v1/recycler/manifests/${id}/export-csv`;
}
