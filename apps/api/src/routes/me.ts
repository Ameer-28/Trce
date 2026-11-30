import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { authMiddleware as defaultAuthMiddleware } from '../middleware/auth.js';
import { profileService } from '../services/profile-service.js';
import { validate } from '../lib/validation.js';

export interface MeRouteDeps {
  authMiddleware?: MiddlewareHandler;
}

export function createMeRoute(deps: MeRouteDeps = {}) {
  const auth = deps.authMiddleware ?? defaultAuthMiddleware;
  const meRoute = new Hono();

  // Middleware autentikasi untuk seluruh endpoint /v1/me
  meRoute.use('*', auth);

  // GET /v1/me
  meRoute.get('/', async (c) => {
    const user = c.get('user');
    const profile = await profileService.getProfile(user.id);

    return c.json({
      data: profile,
    });
  });

  // GET /v1/me/circularity (T-206 Gamifikasi Poin & Lencana)
  meRoute.get('/circularity', async (c) => {
    const user = c.get('user');
    const circularity = await profileService.getUserCircularity(user.id);

    return c.json({
      data: circularity,
    });
  });

  const updateProfileSchema = z.object({
    display_name: z
      .string()
      .trim()
      .min(2, { message: 'Nama tampilan minimal 2 karakter' })
      .max(50, { message: 'Nama tampilan maksimal 50 karakter' })
      .optional(),
    city: z.string().trim().max(100).nullable().optional(),
  });

  // PATCH /v1/me
  meRoute.patch(
    '/',
    validate('json', updateProfileSchema),
    async (c) => {
      const user = c.get('user');
      const body = c.req.valid('json');

      const updated = await profileService.updateProfile(user.id, body);

      return c.json({
        message: 'Profil berhasil diperbarui.',
        data: updated,
      });
    },
  );

  return meRoute;
}

export const meRoute = createMeRoute();
