import { apiClient, downloadBlob } from '@/lib/api-client';
import type {
  BatchQueryInput,
  BatchStatus,
  CompositionSource,
  DropPointItem,
  FiberClass,
  FiberType,
  GarmentCondition,
  InspectDropOffInput,
  RouteRecommendation,
  RouteType,
  SubmitDropOffInput,
} from '@trce/shared';

export interface InspectedGarment {
  id: string;
  public_code: string;
  name: string;
  category: string;
  size: string | null;
  color: string | null;
  condition: GarmentCondition;
  composition_source: CompositionSource;
  fiber_class: FiberClass;
  verified_at: string | null;
  status: string;
  fibers: Array<{
    fiber_type: FiberType;
    percentage: number;
  }>;
}

export interface InspectResult {
  garment: InspectedGarment;
  drop_point: DropPointItem;
  recommendation: RouteRecommendation;
}

export interface DropOffResult {
  success: boolean;
  garment_id: string;
  batch_id: string | null;
  route: RouteType;
  route_label: string;
}

export interface BatchItemDetail {
  batch_id: string;
  garment_id: string;
  added_at: string;
  garment: InspectedGarment;
}

export interface BatchDetail {
  id: string;
  drop_point_id: string;
  route: RouteType;
  status: BatchStatus;
  recipient_name: string | null;
  sealed_at: string | null;
  handed_over_at: string | null;
  created_at: string;
  drop_point: DropPointItem;
  items: BatchItemDetail[];
}

export interface BatchSummary {
  id: string;
  drop_point_id: string;
  route: RouteType;
  status: BatchStatus;
  recipient_name: string | null;
  created_at: string;
  drop_point: {
    id: string;
    name: string;
    city: string;
    address: string | null;
  };
  total_items?: number;
}

export async function fetchOperatorDropPoints(): Promise<DropPointItem[]> {
  const res = await apiClient<{ data: DropPointItem[] }>('/v1/collector/drop-points');
  return res.data;
}

export async function inspectDropOff(data: InspectDropOffInput): Promise<InspectResult> {
  const res = await apiClient<{ message: string; data: InspectResult }>('/v1/collector/inspect', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function submitDropOff(data: SubmitDropOffInput): Promise<DropOffResult> {
  const res = await apiClient<{ message: string; data: DropOffResult }>('/v1/collector/drop-offs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function fetchBatches(query?: BatchQueryInput): Promise<BatchSummary[]> {
  const searchParams = new URLSearchParams();
  if (query?.drop_point_id) searchParams.set('drop_point_id', query.drop_point_id);
  if (query?.status) searchParams.set('status', query.status);
  if (query?.limit) searchParams.set('limit', String(query.limit));

  const qs = searchParams.toString();
  const res = await apiClient<{ data: BatchSummary[] }>(
    `/v1/collector/batches${qs ? `?${qs}` : ''}`,
  );
  return res.data;
}

export async function fetchBatchDetail(id: string): Promise<BatchDetail> {
  const res = await apiClient<{ data: BatchDetail }>(`/v1/collector/batches/${id}`);
  return res.data;
}

export async function sealBatch(id: string, recipientName?: string): Promise<BatchDetail> {
  const res = await apiClient<{ message: string; data: BatchDetail }>(
    `/v1/collector/batches/${id}/seal`,
    {
      method: 'POST',
      body: JSON.stringify({ recipient_name: recipientName }),
    },
  );
  return res.data;
}

export async function handoverBatch(id: string, recipientName: string): Promise<BatchDetail> {
  const res = await apiClient<{ message: string; data: BatchDetail }>(
    `/v1/collector/batches/${id}/handover`,
    {
      method: 'POST',
      body: JSON.stringify({ recipient_name: recipientName }),
    },
  );
  return res.data;
}

export async function downloadBatchCsv(batchId: string): Promise<void> {
  const blob = await downloadBlob(`/v1/collector/batches/${batchId}/export-csv`);
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `manifest-${batchId.slice(0, 8)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(downloadUrl);
}
