import { Hono, type MiddlewareHandler } from 'hono';
import {
  batchQuerySchema,
  handoverBatchSchema,
  inspectDropOffSchema,
  sealBatchSchema,
  submitDropOffSchema,
} from '@trce/shared';
import { authMiddleware as defaultAuthMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/require-role.js';
import { collectorService } from '../services/collector-service.js';
import { validate } from '../lib/validation.js';

export interface CollectorRouteDeps {
  authMiddleware?: MiddlewareHandler;
}

export function createCollectorRoute(deps: CollectorRouteDeps = {}) {
  const auth = deps.authMiddleware ?? defaultAuthMiddleware;
  const collectorRoute = new Hono();

  // Seluruh endpoint /v1/collector memerlukan role collector atau admin
  collectorRoute.use('*', auth);
  collectorRoute.use('*', requireRole('collector', 'admin'));

// GET /v1/collector/drop-points - Daftar titik kumpul yang dikelola oleh collector
collectorRoute.get('/drop-points', async (c) => {
  const user = c.get('user');
  const items = await collectorService.getOperatorDropPoints(user.id);
  return c.json({ data: items });
});

// POST /v1/collector/inspect - Periksa public_code dan token sebelum verifikasi fisik (Layar 1)
collectorRoute.post(
  '/inspect',
  validate('json', inspectDropOffSchema),
  async (c) => {
    const user = c.get('user');
    const body = c.req.valid('json');
    const isAdmin = user.profile.role === 'admin';

    const result = await collectorService.inspectDropOff(user.id, isAdmin, body);

    return c.json({
      message: 'Kode serah-terima valid.',
      data: result,
    });
  },
);

// POST /v1/collector/drop-offs - Proses serah terima pakaian & alokasi batch (FR-031–033)
collectorRoute.post(
  '/drop-offs',
  validate('json', submitDropOffSchema),
  async (c) => {
    const user = c.get('user');
    const body = c.req.valid('json');
    const isAdmin = user.profile.role === 'admin';

    const result = await collectorService.processDropOff(user.id, isAdmin, body);

    return c.json(
      {
        message: 'Pakaian berhasil diterima di titik kumpul dan dialokasikan ke batch.',
        data: result,
      },
      201,
    );
  },
);

// GET /v1/collector/batches - Daftar batch di titik kumpul (FR-034)
collectorRoute.get(
  '/batches',
  validate('query', batchQuerySchema),
  async (c) => {
    const query = c.req.valid('query');
    const result = await collectorService.getBatches(query);

    return c.json({
      data: result.items,
      meta: {
        total: result.items.length,
        limit: query.limit,
      },
    });
  },
);

// GET /v1/collector/batches/:id - Detail manifest batch (FR-034)
collectorRoute.get('/batches/:id', async (c) => {
  const id = c.req.param('id');
  const batch = await collectorService.getBatchById(id);

  return c.json({
    data: batch,
  });
});

// POST /v1/collector/batches/:id/seal - Segel batch pakaian (FR-035 · T-101)
collectorRoute.post(
  '/batches/:id/seal',
  validate('json', sealBatchSchema),
  async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');
    const body = c.req.valid('json');
    const isAdmin = user.profile.role === 'admin';

    const sealedBatch = await collectorService.sealBatch(id, user.id, isAdmin, body.recipient_name);

    return c.json({
      message: 'Batch berhasil disegel dan siap diserahkan ke mitra pendaur ulang.',
      data: sealedBatch,
    });
  },
);

// POST /v1/collector/batches/:id/handover - Serahkan batch ke mitra recycler (FR-035 · T-101)
collectorRoute.post(
  '/batches/:id/handover',
  validate('json', handoverBatchSchema),
  async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');
    const body = c.req.valid('json');
    const isAdmin = user.profile.role === 'admin';

    const handedOverBatch = await collectorService.handoverBatch(
      id,
      user.id,
      isAdmin,
      body.recipient_name,
    );

    return c.json({
      message: `Batch resmi diserahkan ke ${body.recipient_name}. Seluruh pakaian telah diperbarui ke status handed_over.`,
      data: handedOverBatch,
    });
  },
);

// GET /v1/collector/batches/:id/export-csv - Ekspor manifest batch ke CSV RFC 4180 (FR-034 · T-102)
collectorRoute.get('/batches/:id/export-csv', async (c) => {
  const id = c.req.param('id');
  const { csv, filename } = await collectorService.generateBatchCsv(id);

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
});

  return collectorRoute;
}

export const collectorRoute = createCollectorRoute();
