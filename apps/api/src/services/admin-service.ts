import {
  type CreateDropPointInput,
  type UpdateDropPointInput,
  type UserRole,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import {
  adminRepository,
  type DropPointRow,
  type DropPointWithOperator,
  type ProfileRow,
} from '../repositories/admin-repository.js';
import { dropPointRepository } from '../repositories/drop-point-repository.js';

export class AdminService {
  async getAllDropPoints(): Promise<DropPointWithOperator[]> {
    return adminRepository.findAllDropPoints();
  }

  async createDropPoint(input: CreateDropPointInput): Promise<DropPointRow> {
    const created = await adminRepository.createDropPoint(input);
    dropPointRepository.clearCache();
    return created;
  }

  async updateDropPoint(id: string, input: UpdateDropPointInput): Promise<DropPointRow> {
    const updated = await adminRepository.updateDropPoint(id, input);
    dropPointRepository.clearCache();
    return updated;
  }

  async getAllProfiles(): Promise<ProfileRow[]> {
    return adminRepository.findAllProfiles();
  }

  async updateUserRole(userId: string, role: UserRole): Promise<ProfileRow> {
    const updated = await adminRepository.updateUserRole(userId, role);
    if (!updated) {
      throw new AppError('NOT_FOUND', 404, 'Profil pengguna tidak ditemukan.');
    }
    return updated;
  }
}

export const adminService = new AdminService();
