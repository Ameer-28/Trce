import { describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { createCronRoute, verifyCronSecret } from './cron.js';
import { errorHandler } from '../middleware/error-handler.js';
import { env } from '../env.js';

describe('Cron Route (/internal/cron/expire-reservations) (T-107 · R-204)', () => {
  const mockExpire = vi.fn().mockResolvedValue(3);
  const mockClearCache = vi.fn();
  const mockRepo = {
    expireOldReservations: mockExpire,
    clearCache: mockClearCache,
  } as unknown as import('../repositories/listing-repository.js').ListingRepository;

  const app = new Hono();
  app.onError(errorHandler);
  app.route('/internal/cron', createCronRoute({ listingRepo: mockRepo }));

  it('verifyCronSecret returns false for missing, empty, or mismatched secrets', () => {
    expect(verifyCronSecret(undefined, 'secret1234567890')).toBe(false);
    expect(verifyCronSecret('secret', undefined)).toBe(false);
    expect(verifyCronSecret('', 'secret1234567890')).toBe(false);
    expect(verifyCronSecret('secret1234567890', '')).toBe(false);
    expect(verifyCronSecret('short', 'secret1234567890')).toBe(false);
    expect(verifyCronSecret('secret1234567890_longer', 'secret1234567890')).toBe(false);
    expect(verifyCronSecret('secret1234567899', 'secret1234567890')).toBe(false);
    expect(verifyCronSecret('secret1234567890', 'secret1234567890')).toBe(true);
  });

  it('returns 401 UNAUTHORIZED when X-Cron-Secret header is missing', async () => {
    const res = await app.request('/internal/cron/expire-reservations', {
      method: 'POST',
    });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 UNAUTHORIZED when X-Cron-Secret is incorrect (same length)', async () => {
    const wrongSameLength = 'x'.repeat(env.CRON_SECRET.length);
    const res = await app.request('/internal/cron/expire-reservations', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': wrongSameLength,
      },
    });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 UNAUTHORIZED when X-Cron-Secret has different length', async () => {
    const res = await app.request('/internal/cron/expire-reservations', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': 'short',
      },
    });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects GET method with 404 (only POST allowed)', async () => {
    const res = await app.request('/internal/cron/expire-reservations', {
      method: 'GET',
      headers: {
        'X-Cron-Secret': env.CRON_SECRET,
      },
    });
    expect(res.status).toBe(404);
  });

  it('returns 400 VALIDATION_ERROR when days parameter is invalid (< 1 or > 30)', async () => {
    const resZero = await app.request('/internal/cron/expire-reservations?days=0', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': env.CRON_SECRET,
      },
    });
    expect(resZero.status).toBe(400);

    const resTooLarge = await app.request('/internal/cron/expire-reservations?days=35', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': env.CRON_SECRET,
      },
    });
    expect(resTooLarge.status).toBe(400);

    const resNaN = await app.request('/internal/cron/expire-reservations?days=invalid', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': env.CRON_SECRET,
      },
    });
    expect(resNaN.status).toBe(400);
  });

  it('returns 200 with default 7 days and triggers clearCache', async () => {
    mockExpire.mockClear();
    mockClearCache.mockClear();
    const res = await app.request('/internal/cron/expire-reservations', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': env.CRON_SECRET,
      },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.days).toBe(7);
    expect(body.expired_count).toBe(3);
    expect(body.skipped_count).toBe(0);
    expect(mockExpire).toHaveBeenCalledWith(7);
    expect(mockClearCache).toHaveBeenCalled();
  });

  it('returns 200 with object return from repository including skipped_count', async () => {
    mockExpire.mockResolvedValueOnce({ expiredCount: 5, skippedCount: 2 });
    mockClearCache.mockClear();
    const res = await app.request('/internal/cron/expire-reservations?days=7', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': env.CRON_SECRET,
      },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.days).toBe(7);
    expect(body.expired_count).toBe(5);
    expect(body.skipped_count).toBe(2);
    expect(mockClearCache).toHaveBeenCalled();
  });

  it('returns 200 with custom days (e.g. 14)', async () => {
    mockExpire.mockClear();
    mockClearCache.mockClear();
    const res = await app.request('/internal/cron/expire-reservations?days=14', {
      method: 'POST',
      headers: {
        'X-Cron-Secret': env.CRON_SECRET,
      },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.days).toBe(14);
    expect(mockExpire).toHaveBeenCalledWith(14);
    expect(mockClearCache).toHaveBeenCalled();
  });
});
