import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { recyclerManifestQuerySchema } from '@trce/shared';
import { authMiddleware as defaultAuthMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/require-role.js';
import { AppError } from '../lib/errors.js';
import { recyclerService } from '../services/recycler-service.js';
import { validate } from '../lib/validation.js';

export interface RecyclerRouteDeps {
  authMiddleware?: MiddlewareHandler;
}

export function createRecyclerRoute(deps: RecyclerRouteDeps = {}) {
  const auth = deps.authMiddleware ?? defaultAuthMiddleware;
  const recyclerRoute = new Hono();

  // Wajib autentikasi dengan peran collector atau admin (D1 = A · R-104)
  recyclerRoute.use('*', auth);
  recyclerRoute.use('*', requireRole('collector', 'admin'));

  // GET /manifests - Daftar manifest batch untuk recycler
  recyclerRoute.get(
    '/manifests',
    validate('query', recyclerManifestQuerySchema),
    async (c) => {
      const user = c.get('user');
      const query = c.req.valid('query');
      const manifests = await recyclerService.getRecyclerManifests(query, user);
      return c.json({ data: manifests });
    },
  );

  // GET /manifests/:id - Detail manifest batch dan audit kemurnian serat
  recyclerRoute.get('/manifests/:id', async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');
    const uuidSchema = z.string().uuid();
    const parsed = uuidSchema.safeParse(id);
    if (!parsed.success) {
      throw new AppError('BAD_REQUEST', 400, 'Format ID batch tidak valid.');
    }

    const manifest = await recyclerService.getRecyclerManifestDetail(id, user);
    return c.json({ data: manifest });
  });

  // GET /manifests/:id/export-csv - Ekspor manifest batch format CSV
  recyclerRoute.get('/manifests/:id/export-csv', async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');
    const uuidSchema = z.string().uuid();
    const parsed = uuidSchema.safeParse(id);
    if (!parsed.success) {
      throw new AppError('BAD_REQUEST', 400, 'Format ID batch tidak valid.');
    }

    const { csv, filename } = await recyclerService.generateRecyclerManifestCsv(id, user);

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  });

  return recyclerRoute;
}

export const recyclerRoute = createRecyclerRoute();
