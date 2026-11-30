import { apiClient } from '@/lib/api-client';
import type { DropPointItem, DropPointQueryInput, RouteRecommendation } from '@trce/shared';

export interface HandoverIntentResult {
  token: string;
  expires_at: string;
  garment: {
    id: string;
    public_code: string;
    name: string;
  };
  drop_point: {
    id: string;
    name: string;
    address: string | null;
    city: string;
  };
}

export interface GarmentRouteData {
  garment: {
    id: string;
    public_code: string;
    name: string;
    category: string;
    size: string | null;
    color: string | null;
    condition: string;
    composition_source: string;
    fiber_class: string;
    verified_at: string | null;
    status: string;
    fibers: Array<{
      fiber_type: string;
      percentage: number;
    }>;
  };
  recommendation: RouteRecommendation;
  drop_points: DropPointItem[];
}

export async function fetchPublicDropPoints(query?: DropPointQueryInput): Promise<DropPointItem[]> {
  const searchParams = new URLSearchParams();
  if (query?.route) searchParams.set('route', query.route);
  if (query?.city) searchParams.set('city', query.city);
  if (query?.latitude !== undefined) searchParams.set('latitude', String(query.latitude));
  if (query?.longitude !== undefined) searchParams.set('longitude', String(query.longitude));
  if (query?.limit) searchParams.set('limit', String(query.limit));

  const qs = searchParams.toString();
  const res = await apiClient<{ data: DropPointItem[] }>(
    `/v1/public/drop-points${qs ? `?${qs}` : ''}`,
  );
  return res.data;
}

export async function fetchGarmentRoute(
  garmentId: string,
  location?: { latitude?: number; longitude?: number; city?: string },
): Promise<GarmentRouteData> {
  const searchParams = new URLSearchParams();
  if (location?.latitude !== undefined) searchParams.set('latitude', String(location.latitude));
  if (location?.longitude !== undefined) searchParams.set('longitude', String(location.longitude));
  if (location?.city) searchParams.set('city', location.city);

  const qs = searchParams.toString();
  const res = await apiClient<{ data: GarmentRouteData }>(
    `/v1/garments/${garmentId}/route${qs ? `?${qs}` : ''}`,
  );
  return res.data;
}

export async function createHandoverIntent(
  garmentId: string,
  dropPointId: string,
): Promise<HandoverIntentResult> {
  const res = await apiClient<{ message: string; data: HandoverIntentResult }>(
    `/v1/garments/${garmentId}/handover-intents`,
    {
      method: 'POST',
      body: JSON.stringify({ drop_point_id: dropPointId }),
    },
  );
  return res.data;
}
