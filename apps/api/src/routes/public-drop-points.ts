import { Hono } from 'hono';
import { dropPointQuerySchema } from '@trce/shared';
import { dropPointService } from '../services/drop-point-service.js';
import { validate } from '../lib/validation.js';

export const publicDropPointsRoute = new Hono();

// GET /v1/public/drop-points - Direktori publik titik kumpul (FR-023)
publicDropPointsRoute.get(
  '/',
  validate('query', dropPointQuerySchema),
  async (c) => {
    const query = c.req.valid('query');
    const { items } = await dropPointService.getPublicDropPoints(query);

    return c.json({
      data: items,
      meta: {
        total: items.length,
        limit: query.limit,
      },
    });
  },
);
