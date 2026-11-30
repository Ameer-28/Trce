import {
  profileRepository,
  type ProfileRepository,
  type ProfileRow,
} from '../repositories/profile-repository.js';
import { collectorRepository } from '../repositories/collector-repository.js';
import { AppError } from '../lib/errors.js';
import { calculateCircularity, type UserCircularityResult } from '@trce/shared';

export interface UpdateProfileInput {
  display_name?: string;
  city?: string | null;
}

export type ProfileWithOperatorDropPoint = ProfileRow & {
  operator_drop_point_name?: string | null;
};

export class ProfileService {
  constructor(private readonly repo: ProfileRepository = profileRepository) {}

  async getProfile(userId: string): Promise<ProfileWithOperatorDropPoint> {
    const profile = await this.repo.findById(userId);
    if (!profile) {
      throw new AppError('NOT_FOUND', 404, 'Profil pengguna tidak ditemukan.');
    }

    if (profile.role === 'collector') {
      try {
        const points = await collectorRepository.findOperatorDropPoints(userId);
        return {
          ...profile,
          operator_drop_point_name: points[0]?.name ?? null,
        };
      } catch {
        return profile;
      }
    }

    return profile;
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<ProfileRow> {
    await this.getProfile(userId);

    const updates: Partial<ProfileRow> = {};
    if (input.display_name !== undefined) {
      updates.display_name = input.display_name.trim();
    }
    if (input.city !== undefined) {
      updates.city = input.city ? input.city.trim() : null;
    }

    return this.repo.update(userId, updates);
  }

  async getUserCircularity(userId: string): Promise<UserCircularityResult> {
    await this.getProfile(userId);
    const stats = await this.repo.getCircularityStats(userId);
    return calculateCircularity(stats);
  }
}

export const profileService = new ProfileService();
