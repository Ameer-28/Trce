import { Hono } from 'hono';
import { statisticsService } from '../services/statistics-service.js';

export const statisticsRoute = new Hono();

// GET /v1/public/statistics - Ringkasan statistik transparansi platform (FR-036 · T-105)
// Terbuka untuk umum, tanpa memerlukan login.
statisticsRoute.get('/', async (c) => {
  const stats = await statisticsService.getPlatformStatistics();

  return c.json({
    data: stats,
  });
});
