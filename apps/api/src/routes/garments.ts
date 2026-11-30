import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import {
  createGarmentSchema,
  createHandoverIntentBodySchema,
  garmentQuerySchema,
  updateGarmentSchema,
} from '@trce/shared';
import { authMiddleware as defaultAuthMiddleware } from '../middleware/auth.js';
import { garmentService } from '../services/garment-service.js';
import { dropPointService } from '../services/drop-point-service.js';
import { AppError } from '../lib/errors.js';
import { validate } from '../lib/validation.js';

export interface GarmentsRouteDeps {
  authMiddleware?: MiddlewareHandler;
}

export function createGarmentsRoute(deps: GarmentsRouteDeps = {}) {
  const auth = deps.authMiddleware ?? defaultAuthMiddleware;
  const garmentsRoute = new Hono();

  const garmentRouteQuerySchema = z.object({
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    city: z.string().trim().optional(),
  });

  // Seluruh endpoint /v1/garments memerlukan autentikasi
  garmentsRoute.use('*', auth);

// POST /v1/garments - Buat Kartu Pakaian baru (FR-010)
garmentsRoute.post(
  '/',
  validate('json', createGarmentSchema),
  async (c) => {
    const user = c.get('user');
    const body = c.req.valid('json');

    const created = await garmentService.createGarment(user.id, body);

    return c.json(
      {
        message: 'Kartu Pakaian berhasil dibuat.',
        data: created,
      },
      201,
    );
  },
);

// GET /v1/garments - Daftar lemari pakaian milik pengguna (FR-012)
garmentsRoute.get(
  '/',
  validate('query', garmentQuerySchema),
  async (c) => {
    const user = c.get('user');
    const query = c.req.valid('query');

    const result = await garmentService.getGarments(user.id, query);

    return c.json({
      data: result.items,
      meta: {
        total: result.total,
        limit: query.limit,
      },
    });
  },
);

// GET /v1/garments/:id - Detail pakaian milik pengguna (FR-013)
garmentsRoute.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');

  const garment = await garmentService.getGarmentById(id, user.id);

  return c.json({
    data: garment,
  });
});

// GET /v1/garments/:id/route - Rekomendasi rute & titik kumpul sesuai (FR-021/022)
garmentsRoute.get(
  '/:id/route',
  validate('query', garmentRouteQuerySchema),
  async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');
    const query = c.req.valid('query');

    const result = await dropPointService.getGarmentRoute(id, user.id, query);

    return c.json({
      data: result,
    });
  },
);

// POST /v1/garments/:id/handover-intents - Buat token serah-terima sekali pakai (FR-030)
garmentsRoute.post(
  '/:id/handover-intents',
  validate('json', createHandoverIntentBodySchema),
  async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');
    const body = c.req.valid('json');

    const result = await dropPointService.createHandoverIntent(id, user.id, body.drop_point_id);

    return c.json(
      {
        message:
          'Kode serah-terima berhasil dibuat. Simpan atau tunjukkan kode ini kepada petugas di titik kumpul.',
        data: result,
      },
      201,
    );
  },
);


// PATCH /v1/garments/:id - Perbarui data atau komposisi pakaian (FR-013)
garmentsRoute.patch(
  '/:id',
  validate('json', updateGarmentSchema),
  async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');
    const body = c.req.valid('json');

    const updated = await garmentService.updateGarment(id, user.id, body);

    return c.json({
      message: 'Data pakaian berhasil diperbarui.',
      data: updated,
    });
  },
);

// DELETE /v1/garments/:id - Hapus pakaian dari lemari (soft-delete)
garmentsRoute.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');

  await garmentService.deleteGarment(id, user.id);

  return c.json({
    message: 'Pakaian berhasil dihapus dari lemari.',
  });
});

// POST /v1/garments/:id/photos - Unggah foto pakaian atau foto label (FR-015 · T-100)
garmentsRoute.post('/:id/photos', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');

  const formData = await c.req.formData();
  const type = formData.get('type');
  const file = formData.get('file');

  if (type !== 'photo' && type !== 'label_photo') {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Parameter "type" harus bernilai "photo" atau "label_photo".',
    );
  }

  if (!file || typeof file === 'string' || !(file instanceof File)) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Berkas foto tidak ditemukan atau tidak valid.',
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const result = await garmentService.uploadGarmentPhoto(id, user.id, type, {
    buffer,
    mimeType: file.type || 'image/jpeg',
  });

  return c.json(
    {
      message: `${type === 'photo' ? 'Foto pakaian' : 'Foto label'} berhasil diunggah.`,
      data: result,
    },
    201,
  );
});

  return garmentsRoute;
}

export const garmentsRoute = createGarmentsRoute();
