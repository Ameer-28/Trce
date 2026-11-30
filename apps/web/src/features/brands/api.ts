import { apiClient } from '@/lib/api-client';
import type {
  BrandEcoDesignOutput,
  BrandPartner,
  CreateBrandPartnerInput,
  FiberItem,
} from '@trce/shared';

export async function fetchBrands(): Promise<BrandPartner[]> {
  const res = await apiClient<{ data: BrandPartner[] }>('/v1/public/brands');
  return res.data;
}

export async function fetchBrandDetail(slug: string): Promise<BrandPartner> {
  const res = await apiClient<{ data: BrandPartner }>(`/v1/public/brands/${slug}`);
  return res.data;
}

export async function createAdminBrand(payload: CreateBrandPartnerInput): Promise<BrandPartner> {
  const res = await apiClient<{ data: BrandPartner }>('/v1/admin/brands', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function simulateBrandEcoDesign(fibers: FiberItem[]): Promise<BrandEcoDesignOutput> {
  const res = await apiClient<{ data: BrandEcoDesignOutput }>('/v1/public/brands/simulate-design', {
    method: 'POST',
    body: JSON.stringify({ fibers }),
  });
  return res.data;
}
