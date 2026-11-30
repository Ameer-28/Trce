import { apiClient } from '@/lib/api-client';
import type {
  CreateDropPointInput,
  DropPointType,
  RouteType,
  UpdateDropPointInput,
  UserRole,
} from '@trce/shared';

export interface AdminDropPoint {
  id: string;
  name: string;
  type: DropPointType;
  address: string | null;
  city: string;
  latitude: number;
  longitude: number;
  accepted_routes: RouteType[];
  opening_hours: string | null;
  contact: string | null;
  is_active: boolean;
  is_verified: boolean;
  operator_id: string | null;
  created_at: string;
  operator?: {
    id: string;
    display_name: string;
  } | null;
}

export interface AdminUser {
  id: string;
  display_name: string;
  role: UserRole;
  city: string | null;
  created_at: string;
}

export async function fetchAdminDropPoints(): Promise<AdminDropPoint[]> {
  const res = await apiClient<{ data: AdminDropPoint[] }>('/v1/admin/drop-points');
  return res.data;
}

export async function createAdminDropPoint(input: CreateDropPointInput): Promise<AdminDropPoint> {
  const res = await apiClient<{ message: string; data: AdminDropPoint }>('/v1/admin/drop-points', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function updateAdminDropPoint(
  id: string,
  input: UpdateDropPointInput,
): Promise<AdminDropPoint> {
  const res = await apiClient<{ message: string; data: AdminDropPoint }>(
    `/v1/admin/drop-points/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return res.data;
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const res = await apiClient<{ data: AdminUser[] }>('/v1/admin/users');
  return res.data;
}

export async function updateAdminUserRole(userId: string, role: UserRole): Promise<AdminUser> {
  const res = await apiClient<{ message: string; data: AdminUser }>(
    `/v1/admin/users/${userId}/role`,
    {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    },
  );
  return res.data;
}
