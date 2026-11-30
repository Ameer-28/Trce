import type { UserRole } from '@trce/shared';
import { createApp, type AppDeps } from '../app.js';
import { AppError } from '../lib/errors.js';
import type { ProfileRow } from '../repositories/profile-repository.js';

export function bearer(role: UserRole = 'consumer', userId?: string): string {
  const actualId = userId || `usr_test_${role}`;
  return `Bearer test_token_${role}__${actualId}`;
}

export const createTestAuthDeps = (): {
  verifyToken: (token: string) => Promise<{ sub: string; email?: string }>;
  findProfile: (id: string) => Promise<ProfileRow | null>;
} => {
  const userRoles = new Map<string, UserRole>();

  return {
    verifyToken: async (token: string) => {
      if (!token || !token.startsWith('test_token_')) {
        throw new AppError('UNAUTHORIZED', 401, 'Token autentikasi tidak valid atau telah kedaluwarsa.');
      }
      const raw = token.replace('test_token_', '');
      const [roleStr, sub] = raw.split('__');
      if (!roleStr || !sub) {
        throw new AppError('UNAUTHORIZED', 401, 'Payload token tidak valid.');
      }
      const role = roleStr as UserRole;
      userRoles.set(sub, role);
      return {
        sub,
        email: `${sub}@trce.id`,
      };
    },
    findProfile: async (id: string): Promise<ProfileRow | null> => {
      // Default mock profile based on role stored from token
      const role: UserRole =
        userRoles.get(id) ||
        (id.includes('admin') ? 'admin' : id.includes('collector') ? 'collector' : 'consumer');

      return {
        id,
        display_name: 'Test User',
        city: 'Jakarta',
        role,
        created_at: '2026-11-20T00:00:00.000Z',
        updated_at: '2026-11-20T00:00:00.000Z',
      };
    },
  };
};

export function createTestApp(customDeps: Partial<AppDeps> = {}) {
  const defaults = createTestAuthDeps();
  return createApp({
    verifyToken: customDeps.verifyToken ?? defaults.verifyToken,
    findProfile: customDeps.findProfile ?? defaults.findProfile,
    ...customDeps,
  });
}
