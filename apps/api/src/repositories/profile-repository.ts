import { supabaseAdmin } from '../lib/supabase.js';
import type { Database, UserCircularityInput } from '@trce/shared';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export class ProfileRepository {
  async findById(id: string): Promise<ProfileRow | null> {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw error;
    }
    return data;
  }

  async update(id: string, updates: ProfileUpdate): Promise<ProfileRow> {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw error;
    }
    return data;
  }

  async getCircularityStats(userId: string): Promise<UserCircularityInput> {
    const { data: garments, error: garmentError } = await supabaseAdmin
      .from('garments')
      .select('status, composition_source, verified_at, fiber_class')
      .eq('owner_id', userId)
      .is('deleted_at', null);

    if (garmentError) {
      throw garmentError;
    }

    const garmentList = garments || [];

    const { count: listingsCount, error: listingError } = await supabaseAdmin
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', userId);

    if (listingError) {
      throw listingError;
    }

    const total_garments = garmentList.length;
    const label_verified_garments = garmentList.filter(
      (g) => g.composition_source === 'label' || g.verified_at !== null,
    ).length;
    const pure_fiber_garments = garmentList.filter((g) =>
      ['cellulose_pure', 'synthetic_pure', 'other_pure'].includes(g.fiber_class),
    ).length;
    const recycled_garments = garmentList.filter((g) =>
      ['at_drop_point', 'handed_over'].includes(g.status),
    ).length;
    const listedGarmentsCount = garmentList.filter((g) => g.status === 'listed').length;
    const shared_garments = Math.max(listedGarmentsCount, listingsCount || 0);

    return {
      total_garments,
      label_verified_garments,
      pure_fiber_garments,
      recycled_garments,
      shared_garments,
    };
  }
}

export const profileRepository = new ProfileRepository();
