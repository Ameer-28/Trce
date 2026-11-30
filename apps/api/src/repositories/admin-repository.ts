import {
  type CreateDropPointInput,
  type Database,
  type UpdateDropPointInput,
  type UserRole,
} from '@trce/shared';
import { supabaseAdmin } from '../lib/supabase.js';
import { dropPointRepository } from './drop-point-repository.js';

export type DropPointRow = Database['public']['Tables']['drop_points']['Row'];
export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type DropPointWithOperator = DropPointRow & {
  operator?: { id: string; display_name: string | null } | null;
};

export class AdminRepository {
  async findAllDropPoints(): Promise<DropPointWithOperator[]> {
    const { data, error } = await supabaseAdmin
      .from('drop_points')
      .select('*, operator:profiles(id, display_name)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []) as DropPointWithOperator[];
  }

  async createDropPoint(input: CreateDropPointInput): Promise<DropPointRow> {
    dropPointRepository.clearCache();
    const { data, error } = await supabaseAdmin
      .from('drop_points')
      .insert({
        name: input.name,
        type: input.type,
        address: input.address || null,
        city: input.city,
        latitude: input.latitude,
        longitude: input.longitude,
        accepted_routes: input.accepted_routes,
        opening_hours: input.opening_hours || null,
        contact: input.contact || null,
        is_active: input.is_active ?? true,
        is_verified: input.is_verified ?? true,
        operator_id: input.operator_id || null,
      })
      .select()
      .single();

    if (error) throw error;
    return data as DropPointRow;
  }

  async updateDropPoint(id: string, input: UpdateDropPointInput): Promise<DropPointRow> {
    dropPointRepository.clearCache();
    const { data, error } = await supabaseAdmin
      .from('drop_points')
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as DropPointRow;
  }

  async findAllProfiles(): Promise<ProfileRow[]> {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as ProfileRow[];
  }

  async updateUserRole(userId: string, role: UserRole): Promise<ProfileRow> {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({
        role,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data as ProfileRow;
  }
}

export const adminRepository = new AdminRepository();
