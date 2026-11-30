import { Hono, type MiddlewareHandler } from 'hono';
import { createExchangeRequestSchema, createListingSchema, listingQuerySchema } from '@trce/shared';
import { authMiddleware as defaultAuthMiddleware } from '../middleware/auth.js';
import { requireRole } from '../middleware/require-role.js';
import { listingService } from '../services/listing-service.js';
import { validate } from '../lib/validation.js';

export interface ListingsRouteDeps {
  authMiddleware?: MiddlewareHandler;
}

export function createListingsRoute(deps: ListingsRouteDeps = {}) {
  const auth = deps.authMiddleware ?? defaultAuthMiddleware;
  const listingsRoute = new Hono();

  // GET /v1/listings - Jelajah listing publik (FR-041, tanpa login)
  listingsRoute.get('/', validate('query', listingQuerySchema), async (c) => {
    const query = c.req.valid('query');
    const result = await listingService.getListings(query);

    return c.json({
      data: result.items,
      meta: {
        total: result.total,
        limit: query.limit,
      },
    });
  });

  // GET /v1/listings/my - Daftar listing milik pengguna yang sedang masuk (wajib sebelum /:id)
  listingsRoute.get('/my', auth, async (c) => {
    const user = c.get('user');
    const items = await listingService.getMyListings(user.id);

    return c.json({
      data: items,
    });
  });

  // GET /v1/listings/:id - Detail listing publik (FR-041, tanpa login)
  listingsRoute.get('/:id', async (c) => {
    const id = c.req.param('id');
    const listing = await listingService.getListingById(id);

    return c.json({
      data: listing,
    });
  });

  // POST /v1/listings - Pasang pakaian untuk tukar/donasi (FR-040, auth required)
  listingsRoute.post('/', auth, validate('json', createListingSchema), async (c) => {
    const user = c.get('user');
    const body = c.req.valid('json');

    const created = await listingService.createListing(user.id, body);

    return c.json(
      {
        message: 'Pakaian berhasil dipasang untuk tukar/donasi.',
        data: created,
      },
      201,
    );
  });

  // DELETE /v1/listings/:id - Batalkan listing (FR-044, auth required)
  listingsRoute.delete('/:id', auth, async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');

    await listingService.cancelListing(id, user.id);

    return c.json({
      message: 'Listing pakaian berhasil dibatalkan.',
    });
  });

  // GET /v1/listings/:id/requests - Daftar permintaan pertukaran untuk pemilik (FR-042, auth required)
  listingsRoute.get('/:id/requests', auth, async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');

    const requests = await listingService.getListingRequests(id, user.id);

    return c.json({
      data: requests,
    });
  });

  // POST /v1/listings/:id/requests - Ajukan permintaan pertukaran/donasi (FR-042, auth required)
  listingsRoute.post(
    '/:id/requests',
    auth,
    validate('json', createExchangeRequestSchema),
    async (c) => {
      const user = c.get('user');
      const id = c.req.param('id');
      const body = c.req.valid('json');

      const request = await listingService.createExchangeRequest(id, user.id, body.message);

      return c.json(
        {
          message: 'Permintaan pertukaran berhasil diajukan.',
          data: request,
        },
        201,
      );
    },
  );

  // POST /v1/listings/expire-reservations - Job kedaluwarsa reservasi > 7 hari (FR-043 · T-107 · Admin only)
  listingsRoute.post('/expire-reservations', auth, requireRole('admin'), async (c) => {
    const daysQuery = c.req.query('days');
    const days = daysQuery ? Math.max(1, parseInt(daysQuery, 10) || 7) : 7;

    const result = await listingService.expireReservations(days);
    const expiredCount = typeof result === 'number' ? result : result.expiredCount;
    const skippedCount = typeof result === 'number' ? 0 : result.skippedCount;

    return c.json({
      message: `${expiredCount} reservasi pakaian yang melebihi ${days} hari berhasil dibatalkan dan dikembalikan ke lemari aktif pemilik.`,
      data: {
        expired_count: expiredCount,
        skipped_count: skippedCount,
        cutoff_days: days,
      },
    });
  });

  return listingsRoute;
}

export const listingsRoute = createListingsRoute();
