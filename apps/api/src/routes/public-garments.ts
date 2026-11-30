import { Hono } from 'hono';
import { isValidPublicCode } from '@trce/shared';
import { garmentService } from '../services/garment-service.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { AppError } from '../lib/errors.js';

export const publicGarmentsRoute = new Hono();

// Rate limiting khusus endpoint publik: 60 request/menit (PRD FR-014 / T-033)
publicGarmentsRoute.use('*', createRateLimiter({ windowMs: 60 * 1000, max: 60 }));

// GET /v1/public/garments/:code - Tampilan publik Kartu Pakaian (tanpa login, timeline anonim)
publicGarmentsRoute.get('/:code', async (c) => {
  const code = c.req.param('code');

  if (!isValidPublicCode(code)) {
    throw new AppError(
      'BAD_REQUEST',
      400,
      'Format kode publik tidak valid. Format yang benar: TR-XXXXXXXX',
    );
  }

  const garment = await garmentService.getPublicGarment(code.toUpperCase());

  return c.json({
    data: garment,
  });
});
