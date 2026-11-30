import { Hono, type MiddlewareHandler } from 'hono';
import {
  createBrandPartnerSchema,
  createDropPointSchema,
  updateDropPointSchema,
  updateUserRoleSchema,
} from '@trce/shared';
import { authMiddleware as defaultAuthMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/require-role.js';
import { adminService } from '../services/admin-service.js';
import { brandService } from '../services/brand-service.js';
import { validate } from '../lib/validation.js';

export interface AdminRouteDeps {
  authMiddleware?: MiddlewareHandler;
}

export function createAdminRoute(deps: AdminRouteDeps = {}) {
  const auth = deps.authMiddleware ?? defaultAuthMiddleware;
  const adminRoute = new Hono();

  // Seluruh endpoint /v1/admin dilindungi guard role admin
  adminRoute.use('*', auth);
  adminRoute.use('*', requireRole('admin'));

  // GET /v1/admin/drop-points - Ambil semua titik kumpul (aktif & nonaktif)
  adminRoute.get('/drop-points', async (c) => {
    const points = await adminService.getAllDropPoints();
    return c.json({ data: points });
  });

  // POST /v1/admin/drop-points - Buat titik kumpul baru (FR-050 · T-103)
  adminRoute.post(
    '/drop-points',
    validate('json', createDropPointSchema),
    async (c) => {
      const body = c.req.valid('json');
      const created = await adminService.createDropPoint(body);

      return c.json(
        {
          message: 'Titik kumpul baru berhasil ditambahkan.',
          data: created,
        },
        201,
      );
    },
  );

  // PATCH /v1/admin/drop-points/:id - Perbarui data titik kumpul
  adminRoute.patch(
    '/drop-points/:id',
    validate('json', updateDropPointSchema),
    async (c) => {
      const id = c.req.param('id');
      const body = c.req.valid('json');
      const updated = await adminService.updateDropPoint(id, body);

      return c.json({
        message: 'Data titik kumpul berhasil diperbarui.',
        data: updated,
      });
    },
  );

  // GET /v1/admin/users - Ambil semua pengguna beserta peran saat ini
  adminRoute.get('/users', async (c) => {
    const users = await adminService.getAllProfiles();
    return c.json({ data: users });
  });

  // PATCH /v1/admin/users/:id/role - Ubah peran pengguna (consumer/collector/admin) (FR-050 · T-103)
  adminRoute.patch(
    '/users/:id/role',
    validate('json', updateUserRoleSchema),
    async (c) => {
      const id = c.req.param('id');
      const body = c.req.valid('json');
      const updated = await adminService.updateUserRole(id, body.role);

      return c.json({
        message: `Peran pengguna "${updated.display_name}" berhasil diubah menjadi "${updated.role}".`,
        data: updated,
      });
    },
  );

  // POST /v1/admin/brands - Tambah mitra merek sirkular baru
  adminRoute.post('/brands', validate('json', createBrandPartnerSchema), async (c) => {
    const body = c.req.valid('json');
    const created = await brandService.createBrand(body);

    return c.json(
      {
        message: `Mitra merek "${created.name}" berhasil ditambahkan.`,
        data: created,
      },
      201,
    );
  });

  return adminRoute;
}

export const adminRoute = createAdminRoute();
