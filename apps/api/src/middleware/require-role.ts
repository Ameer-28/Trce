import type { MiddlewareHandler } from 'hono';
import type { Database } from '@trce/shared';
import { AppError } from '../lib/errors.js';

type UserRole = Database['public']['Enums']['user_role'];

export function requireRole(...allowedRoles: UserRole[]): MiddlewareHandler {
  return async (c, next) => {
    const user = c.get('user');

    if (!user || !user.profile) {
      throw new AppError('UNAUTHORIZED', 401, 'Autentikasi diperlukan.');
    }

    if (!allowedRoles.includes(user.profile.role)) {
      throw new AppError(
        'FORBIDDEN',
        403,
        'Akses ditolak. Anda tidak memiliki izin untuk melakukan tindakan ini.',
      );
    }

    await next();
  };
}
