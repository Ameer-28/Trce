import { Hono, type MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { env } from './env.js';
import { logger } from './lib/logger.js';
import { errorHandler } from './middleware/error-handler.js';
import { createRateLimiter } from './middleware/rate-limit.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { createAuthMiddleware, type TokenVerifier } from './middleware/auth.js';
import type { ProfileRow } from './repositories/profile-repository.js';
import { healthRepository, type IHealthRepository } from './repositories/health-repository.js';
import { createMeRoute } from './routes/me.js';
import { createGarmentsRoute } from './routes/garments.js';
import { publicGarmentsRoute } from './routes/public-garments.js';
import { createListingsRoute } from './routes/listings.js';
import { createExchangeRequestsRoute } from './routes/exchange-requests.js';
import { publicDropPointsRoute } from './routes/public-drop-points.js';
import { createCollectorRoute } from './routes/collector.js';
import { statisticsRoute } from './routes/statistics.js';
import { createAdminRoute } from './routes/admin.js';
import { createRecyclerRoute } from './routes/recycler.js';
import { brandsRoute } from './routes/brands.js';
import { createCronRoute, type CronRouteDeps } from './routes/cron.js';

export interface AppDeps {
  verifyToken?: TokenVerifier;
  findProfile?: (id: string) => Promise<ProfileRow | null>;
  authMiddleware?: MiddlewareHandler;
  healthRepository?: IHealthRepository;
  cronDeps?: CronRouteDeps;
}

export function createApp(deps: AppDeps = {}) {
  const auth =
    deps.authMiddleware ??
    createAuthMiddleware({
      verifyToken: deps.verifyToken,
      findProfile: deps.findProfile,
    });
  const healthRepo = deps.healthRepository ?? healthRepository;

  const app = new Hono();

  // Global Middlewares
  app.use('*', requestIdMiddleware);
  app.use('*', secureHeaders());
  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) return env.ALLOWED_ORIGINS_ARRAY[0] || '*';
        if (env.ALLOWED_ORIGINS_ARRAY.includes(origin)) return origin;
        if (env.NODE_ENV === 'development') return origin;
        return null;
      },
      allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
      maxAge: 86400,
    }),
  );

  // Normalize non-Error throws (e.g. PostgrestError plain objects) so Hono errorHandler & CORS always run
  app.use('*', async (_c, next) => {
    try {
      await next();
    } catch (err: unknown) {
      if (err instanceof Error) {
        throw err;
      }
      const message =
        typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : String(err);
      throw new Error(message);
    }
  });

  // General rate limit: 120 req/min in production; 600 req/min in dev/test to avoid localhost E2E bursts
  const generalRateLimitMax = env.NODE_ENV === 'production' ? 120 : 600;
  app.use('*', createRateLimiter({ windowMs: 60 * 1000, max: generalRateLimitMax }));

  // Error handling
  app.onError(errorHandler);

  // Health check endpoint (lightweight, no DB)
  app.get('/health', (c) => {
    return c.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'trce-api',
    });
  });

  // Database keep-alive & health check (timeout 3 seconds, returns 200 on success, 503 on error)
  app.get('/health/db', async (c) => {
    try {
      const isConnected = await healthRepo.pingDatabase(AbortSignal.timeout(3000));
      if (!isConnected) {
        return c.json({ status: 'error' }, 503);
      }
      return c.json({ status: 'ok' }, 200);
    } catch (err: unknown) {
      // Expected on DB ping timeout or network failure; responds 503
      logger.warn('Database health check request failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      return c.json({ status: 'error' }, 503);
    }
  });

  // Lightweight HTTP caching for public read-only catalog/drop-points/brands endpoints
  app.use('*', async (c, next) => {
    await next();
    if (c.req.method !== 'GET' || c.res.status !== 200) return;
    const path = c.req.path;
    const isPublicRead =
      path.startsWith('/v1/public/') ||
      (path === '/v1/listings' && !c.req.header('authorization'));
    if (isPublicRead && !c.res.headers.has('Cache-Control')) {
      c.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    }
  });

  // Mount routes with auth injected
  app.route('/v1/me', createMeRoute({ authMiddleware: auth }));
  app.route('/v1/garments', createGarmentsRoute({ authMiddleware: auth }));
  app.route('/v1/public/garments', publicGarmentsRoute);
  app.route('/v1/public/drop-points', publicDropPointsRoute);
  app.route('/v1/listings', createListingsRoute({ authMiddleware: auth }));
  app.route('/v1/exchange-requests', createExchangeRequestsRoute({ authMiddleware: auth }));
  app.route('/v1/collector', createCollectorRoute({ authMiddleware: auth }));
  app.route('/v1/public/statistics', statisticsRoute);
  app.route('/v1/admin', createAdminRoute({ authMiddleware: auth }));
  const recycler = createRecyclerRoute({ authMiddleware: auth });
  app.route('/v1/recycler', recycler);
  app.route('/v1/public/brands', brandsRoute);
  app.route('/internal/cron', createCronRoute(deps.cronDeps));

  return app;
}

export const app = createApp();
