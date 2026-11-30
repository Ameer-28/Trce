import { Hono } from 'hono';
import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../env.js';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { listingRepository, type ListingRepository } from '../repositories/listing-repository.js';

export interface CronRouteDeps {
  listingRepo?: ListingRepository;
}

const cronQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(30).default(7),
});

export function verifyCronSecret(providedSecret?: string, expectedSecret?: string): boolean {
  if (!providedSecret || !expectedSecret || providedSecret.length === 0 || expectedSecret.length === 0) {
    return false;
  }
  // Gunakan SHA-256 digest agar kedua buffer selalu memiliki panjang tepat 32 byte,
  // mencegah RangeError pada timingSafeEqual dan timing leak terhadap panjang string.
  const providedHash = crypto.createHash('sha256').update(providedSecret, 'utf8').digest();
  const expectedHash = crypto.createHash('sha256').update(expectedSecret, 'utf8').digest();
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

export function createCronRoute(deps: CronRouteDeps = {}) {
  const repo = deps.listingRepo ?? listingRepository;
  const cron = new Hono();

  // Middleware verifikasi header X-Cron-Secret via timingSafeEqual
  cron.use('*', async (c, next) => {
    const secretHeader = c.req.header('x-cron-secret') || c.req.header('X-Cron-Secret');
    const isValid = verifyCronSecret(secretHeader, env.CRON_SECRET);

    if (!isValid) {
      throw new AppError('UNAUTHORIZED', 401, 'Kredensial cron tidak valid atau header X-Cron-Secret tidak ditemukan.');
    }

    await next();
  });

  const handleExpire = async (c: import('hono').Context) => {
    const rawDays = c.req.query('days');
    const parsed = cronQuerySchema.safeParse({ days: rawDays !== undefined ? rawDays : 7 });

    if (!parsed.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        'Parameter days harus berupa bilangan bulat antara 1 dan 30.',
        parsed.error.issues,
      );
    }

    const { days } = parsed.data;
    const result = await repo.expireOldReservations(days);
    const expiredCount = typeof result === 'number' ? result : result.expiredCount;
    const skippedCount = typeof result === 'number' ? 0 : result.skippedCount;

    // Invalidate cache setelah mutasi kedaluwarsa reservasi
    if (typeof (repo as { clearCache?: () => void }).clearCache === 'function') {
      (repo as { clearCache?: () => void }).clearCache?.();
    }

    logger.info('Cron expire reservations completed', {
      days,
      expiredCount,
      skippedCount,
    });

    return c.json({
      success: true,
      days,
      expired_count: expiredCount,
      skipped_count: skippedCount,
    });
  };

  // Hanya izinkan metode POST untuk eksekusi tugas terjadwal
  cron.post('/expire-reservations', handleExpire);

  return cron;
}

export const cronRoute = createCronRoute();
