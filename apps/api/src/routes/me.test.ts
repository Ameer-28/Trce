import { describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { profileRepository } from '../repositories/profile-repository.js';
import { requireRole } from '../middleware/require-role.js';
import { createAuthMiddleware } from '../middleware/auth.js';
import { errorHandler } from '../middleware/error-handler.js';
import { bearer, createTestApp, createTestAuthDeps } from '../test/helpers.js';

describe('/v1/me and Auth Middleware', () => {
  const app = createTestApp();

  it('returns 401 UNAUTHORIZED when no token is sent', async () => {
    const res = await app.request('/v1/me');
    expect(res.status).toBe(401);

    const json = await res.json();
    expect(json.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 UNAUTHORIZED when invalid token is sent', async () => {
    const res = await app.request('/v1/me', {
      headers: {
        Authorization: 'Bearer invalid_garbage_token',
      },
    });
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 200 and profile data when valid test token is sent', async () => {
    vi.spyOn(profileRepository, 'findById').mockResolvedValueOnce({
      id: 'usr_test_1',
      display_name: 'Budi Sirkular',
      city: 'Bandung',
      role: 'consumer',
      created_at: '2026-11-18T00:00:00.000Z',
      updated_at: '2026-11-18T00:00:00.000Z',
    });

    const res = await app.request('/v1/me', {
      headers: {
        Authorization: bearer('consumer', 'usr_test_1'),
      },
    });
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.data.id).toBe('usr_test_1');
    expect(json.data.display_name).toBe('Budi Sirkular');
  });

  it('PATCH /v1/me updates profile successfully', async () => {
    vi.spyOn(profileRepository, 'findById').mockResolvedValueOnce({
      id: 'usr_test_1',
      display_name: 'Budi Sirkular',
      city: 'Bandung',
      role: 'consumer',
      created_at: '2026-11-18T00:00:00.000Z',
      updated_at: '2026-11-18T00:00:00.000Z',
    });

    vi.spyOn(profileRepository, 'update').mockResolvedValueOnce({
      id: 'usr_test_1',
      display_name: 'Budi Baru',
      city: 'Jakarta Selatan',
      role: 'consumer',
      created_at: '2026-11-18T00:00:00.000Z',
      updated_at: '2026-11-18T01:00:00.000Z',
    });

    const res = await app.request('/v1/me', {
      method: 'PATCH',
      headers: {
        Authorization: bearer('consumer', 'usr_test_1'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        display_name: 'Budi Baru',
        city: 'Jakarta Selatan',
      }),
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.display_name).toBe('Budi Baru');
    expect(json.data.city).toBe('Jakarta Selatan');
  });

  it('PATCH /v1/me rejects invalid display_name (< 2 chars)', async () => {
    const res = await app.request('/v1/me', {
      method: 'PATCH',
      headers: {
        Authorization: bearer('consumer', 'usr_test_1'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        display_name: 'A',
      }),
    });

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe('VALIDATION_ERROR');
  });

  it('requireRole returns 403 FORBIDDEN when user lacks required role', async () => {
    const auth = createAuthMiddleware(createTestAuthDeps());
    const testApp = new Hono();
    testApp.onError(errorHandler);
    testApp.use('*', auth);
    testApp.get('/admin-only', requireRole('admin'), (c) => c.text('admin zone'));

    const res = await testApp.request('/admin-only', {
      headers: {
        Authorization: bearer('consumer', 'user1'),
      },
    });

    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error.code).toBe('FORBIDDEN');
  });

  it('requireRole permits access when user has required role', async () => {
    const auth = createAuthMiddleware(createTestAuthDeps());
    const testApp = new Hono();
    testApp.onError(errorHandler);
    testApp.use('*', auth);
    testApp.get('/admin-only', requireRole('admin'), (c) => c.text('admin zone'));

    const res = await testApp.request('/admin-only', {
      headers: {
        Authorization: bearer('admin', 'admin_1'),
      },
    });

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('admin zone');
  });

  describe('GET /v1/me/circularity (T-206)', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await app.request('/v1/me/circularity');
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 200 with circularity stats, points, level, and badges', async () => {
      vi.spyOn(profileRepository, 'findById').mockResolvedValueOnce({
        id: 'usr_test_1',
        display_name: 'Budi Sirkular',
        city: 'Bandung',
        role: 'consumer',
        created_at: '2026-11-18T00:00:00.000Z',
        updated_at: '2026-11-18T00:00:00.000Z',
      });

      vi.spyOn(profileRepository, 'getCircularityStats').mockResolvedValueOnce({
        total_garments: 5,
        label_verified_garments: 3,
        pure_fiber_garments: 2,
        recycled_garments: 1,
        shared_garments: 1,
      });

      const res = await app.request('/v1/me/circularity', {
        headers: {
          Authorization: bearer('consumer', 'usr_test_1'),
        },
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toBeDefined();
      expect(json.data.points).toBeGreaterThan(0);
      expect(json.data.level.title).toBeDefined();
      expect(Array.isArray(json.data.badges)).toBe(true);
      expect(json.data.badges.length).toBe(6);

      const firstGarmentBadge = json.data.badges.find(
        (b: { id: string }) => b.id === 'first_garment',
      );
      expect(firstGarmentBadge?.unlocked).toBe(true);
    });

    it('returns 404 when profile does not exist', async () => {
      vi.spyOn(profileRepository, 'findById').mockResolvedValueOnce(null);

      const res = await app.request('/v1/me/circularity', {
        headers: {
          Authorization: bearer('consumer', 'usr_test_1'),
        },
      });

      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error.code).toBe('NOT_FOUND');
    });
  });
});
