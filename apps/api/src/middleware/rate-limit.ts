import type { MiddlewareHandler } from 'hono';
import { AppError } from '../lib/errors.js';
import { env } from '../env.js';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  store?: RateLimitStore;
  trustedProxyHops?: number;
}

export interface RateLimitResult {
  count: number;
  resetTime: number;
}

export interface RateLimitStore {
  increment(key: string, windowMs: number): Promise<RateLimitResult>;
}

export class InMemoryRateLimitStore implements RateLimitStore {
  private store = new Map<string, { count: number; resetTime: number }>();
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  constructor(cleanupPeriodMs = 60_000) {
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, record] of this.store.entries()) {
        if (now > record.resetTime) {
          this.store.delete(key);
        }
      }
    }, cleanupPeriodMs);

    if (this.cleanupInterval.unref) {
      this.cleanupInterval.unref();
    }
  }

  async increment(key: string, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    const record = this.store.get(key);

    if (!record || now > record.resetTime) {
      const newRecord = {
        count: 1,
        resetTime: now + windowMs,
      };
      this.store.set(key, newRecord);
      return newRecord;
    }

    record.count += 1;
    return record;
  }

  clear(): void {
    this.store.clear();
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

/**
 * Mengekstrak alamat IP klien yang tepercaya berdasarkan TRUSTED_PROXY_HOPS (R-106).
 * Alih-alih mengambil IP paling kiri (yang dapat dipalsukan klien), kita mengambil IP
 * ke-N dari KANAN sesuai jumlah proxy terpercaya di depan aplikasi.
 */
export function extractClientIp(
  xForwardedFor?: string | null,
  cfConnectingIp?: string | null,
  trustedProxyHops = env.TRUSTED_PROXY_HOPS,
): string {
  if (xForwardedFor) {
    const hops = xForwardedFor
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (hops.length > 0) {
      const targetIndex = hops.length - Math.max(1, trustedProxyHops);
      return hops[targetIndex] ?? hops[0] ?? '127.0.0.1';
    }
  }

  if (cfConnectingIp && cfConnectingIp.trim()) {
    return cfConnectingIp.trim();
  }

  return '127.0.0.1';
}

/**
 * Rate Limiter Middleware.
 * Menggunakan InMemoryRateLimitStore per-instance (R-201).
 * Batasan: Single instance in-memory; koordinasi multi-instance terdistribusi ditunda ke P2 (T-200).
 */
export function createRateLimiter(options: RateLimitOptions): MiddlewareHandler {
  const store = options.store || new InMemoryRateLimitStore(options.windowMs * 2);
  const hops = options.trustedProxyHops ?? env.TRUSTED_PROXY_HOPS;

  return async (c, next) => {
    const ip = extractClientIp(
      c.req.header('x-forwarded-for'),
      c.req.header('cf-connecting-ip'),
      hops,
    );

    const result = await store.increment(ip, options.windowMs);

    c.header('X-RateLimit-Limit', String(options.max));
    c.header('X-RateLimit-Remaining', String(Math.max(0, options.max - result.count)));
    c.header('X-RateLimit-Reset', String(Math.ceil(result.resetTime / 1000)));

    if (result.count > options.max) {
      throw new AppError(
        'TOO_MANY_REQUESTS',
        429,
        'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.',
      );
    }

    await next();
  };
}
