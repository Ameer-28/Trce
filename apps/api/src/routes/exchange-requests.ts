import { Hono, type MiddlewareHandler } from 'hono';
import { respondExchangeRequestSchema } from '@trce/shared';
import { authMiddleware as defaultAuthMiddleware } from '../middleware/auth.js';
import { listingService } from '../services/listing-service.js';
import { validate } from '../lib/validation.js';

export interface ExchangeRequestsRouteDeps {
  authMiddleware?: MiddlewareHandler;
}

export function createExchangeRequestsRoute(deps: ExchangeRequestsRouteDeps = {}) {
  const auth = deps.authMiddleware ?? defaultAuthMiddleware;
  const exchangeRequestsRoute = new Hono();

  // Seluruh endpoint exchange-requests memerlukan autentikasi
  exchangeRequestsRoute.use('*', auth);

  // GET /v1/exchange-requests/my - Daftar permintaan yang diajukan oleh pengguna saat ini
  exchangeRequestsRoute.get('/my', async (c) => {
    const user = c.get('user');
    const requests = await listingService.getMyExchangeRequests(user.id);

    return c.json({
      data: requests,
    });
  });

  // POST /v1/exchange-requests/:id/respond - Pemilik menerima / menolak permintaan (FR-042)
  exchangeRequestsRoute.post(
    '/:id/respond',
    validate('json', respondExchangeRequestSchema),
    async (c) => {
      const user = c.get('user');
      const id = c.req.param('id');
      const { action } = c.req.valid('json');

      await listingService.respondExchangeRequest(id, user.id, action);

      return c.json({
        message:
          action === 'accept'
            ? 'Permintaan berhasil diterima. Status pakaian kini direservasi untuk serah terima.'
            : 'Permintaan berhasil ditolak.',
      });
    },
  );

  // POST /v1/exchange-requests/:id/cancel - Pemohon membatalkan permintaannya sendiri (FR-044)
  exchangeRequestsRoute.post('/:id/cancel', async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');

    await listingService.cancelExchangeRequest(id, user.id);

    return c.json({
      message: 'Permintaan berhasil dibatalkan.',
    });
  });

  // POST /v1/exchange-requests/:id/confirm-receipt - Pemohon mengonfirmasi penerimaan pakaian (FR-043 / T-042)
  exchangeRequestsRoute.post('/:id/confirm-receipt', async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');

    const transferredGarment = await listingService.confirmReceipt(id, user.id);

    return c.json({
      message: 'Konfirmasi penerimaan berhasil! Kepemilikan pakaian telah resmi berpindah ke lemari Anda.',
      data: transferredGarment,
    });
  });

  return exchangeRequestsRoute;
}

export const exchangeRequestsRoute = createExchangeRequestsRoute();
