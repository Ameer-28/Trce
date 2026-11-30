import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import {
  createRateLimiter,
  extractClientIp,
  InMemoryRateLimitStore,
} from './rate-limit.js';
import { errorHandler } from './error-handler.js';

describe('Rate Limiter Middleware & Stores (T-200)', () => {
  describe('InMemoryRateLimitStore', () => {
    it('increments request count and tracks resetTime', async () => {
      const store = new InMemoryRateLimitStore();
      const r1 = await store.increment('1.2.3.4', 1000);
      expect(r1.count).toBe(1);

      const r2 = await store.increment('1.2.3.4', 1000);
      expect(r2.count).toBe(2);

      const rDiff = await store.increment('5.6.7.8', 1000);
      expect(rDiff.count).toBe(1);

      store.destroy();
    });
  });

  describe('createRateLimiter middleware', () => {
    it('allows requests within limit and attaches rate limit headers', async () => {
      const app = new Hono();
      app.onError(errorHandler);
      const store = new InMemoryRateLimitStore();
      app.use('*', createRateLimiter({ windowMs: 10_000, max: 2, store }));
      app.get('/test', (c) => c.text('ok'));

      const res1 = await app.request('/test');
      expect(res1.status).toBe(200);
      expect(res1.headers.get('X-RateLimit-Limit')).toBe('2');
      expect(res1.headers.get('X-RateLimit-Remaining')).toBe('1');

      const res2 = await app.request('/test');
      expect(res2.status).toBe(200);
      expect(res2.headers.get('X-RateLimit-Remaining')).toBe('0');

      const res3 = await app.request('/test');
      expect(res3.status).toBe(429);
      const json = await res3.json();
      expect(json.error.code).toBe('TOO_MANY_REQUESTS');

      store.destroy();
    });

    it('aggregates rate limits based on trusted proxy hops and rejects spoofed leftmost IP (R-106)', async () => {
      const app = new Hono();
      app.onError(errorHandler);
      const store = new InMemoryRateLimitStore();
      app.use(
        '*',
        createRateLimiter({
          windowMs: 10_000,
          max: 2,
          store,
          trustedProxyHops: 1,
        }),
      );
      app.get('/api/test', (c) => c.text('ok'));

      // Attacker attempts to bypass rate limit by rotating the leftmost IP
      const res1 = await app.request('/api/test', {
        headers: {
          'X-Forwarded-For': '1.1.1.1, 203.0.113.195',
        },
      });
      expect(res1.status).toBe(200);

      const res2 = await app.request('/api/test', {
        headers: {
          'X-Forwarded-For': '2.2.2.2, 203.0.113.195',
        },
      });
      expect(res2.status).toBe(200);

      // Third request from same real-ip must be blocked (429) despite different spoofed IP
      const res3 = await app.request('/api/test', {
        headers: {
          'X-Forwarded-For': '3.3.3.3, 203.0.113.195',
        },
      });
      expect(res3.status).toBe(429);
      const json = await res3.json();
      expect(json.error.code).toBe('TOO_MANY_REQUESTS');

      // But a request from a different real-ip should be allowed
      const resDiff = await app.request('/api/test', {
        headers: {
          'X-Forwarded-For': '1.1.1.1, 198.51.100.88',
        },
      });
      expect(resDiff.status).toBe(200);

      store.destroy();
    });
  });

  describe('extractClientIp (R-106)', () => {
    it('returns the single IP when only one hop exists', () => {
      expect(extractClientIp('203.0.113.1', null, 1)).toBe('203.0.113.1');
    });

    it('extracts real IP from the right based on TRUSTED_PROXY_HOPS = 1', () => {
      expect(extractClientIp('spoofed-ip, real-ip', null, 1)).toBe('real-ip');
      expect(extractClientIp('1.1.1.1, 2.2.2.2, 203.0.113.50', null, 1)).toBe('203.0.113.50');
    });

    it('extracts client IP with TRUSTED_PROXY_HOPS = 2 (e.g. CDN -> Reverse Proxy -> App)', () => {
      expect(
        extractClientIp('spoofed-fake, client-real-ip, reverse-proxy-ip', null, 2),
      ).toBe('client-real-ip');
    });

    it('falls back to leftmost IP if header has fewer hops than TRUSTED_PROXY_HOPS', () => {
      expect(extractClientIp('single-ip', null, 3)).toBe('single-ip');
    });

    it('falls back to cf-connecting-ip if x-forwarded-for is missing', () => {
      expect(extractClientIp(null, '198.51.100.77', 1)).toBe('198.51.100.77');
    });

    it('falls back to 127.0.0.1 if no proxy headers are present', () => {
      expect(extractClientIp(null, null, 1)).toBe('127.0.0.1');
      expect(extractClientIp('', '', 1)).toBe('127.0.0.1');
    });
  });
});
