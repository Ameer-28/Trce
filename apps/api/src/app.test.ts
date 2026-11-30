import { describe, expect, it, vi } from 'vitest';
import { app, createApp } from './app.js';
import { healthRepository } from './repositories/health-repository.js';

describe('API Health and Core Infrastructure (R-102)', () => {
  it('GET /health returns 200 and ok status without touching DB', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.status).toBe('ok');
    expect(data.service).toBe('trce-api');
    expect(res.headers.get('x-request-id')).toBeTruthy();
  });

  it('GET /non-existent returns 404', async () => {
    const res = await app.request('/non-existent');
    expect(res.status).toBe(404);
  });

  describe('GET /health/db (real DB health query)', () => {
    it('returns 200 { status: "ok" } when database query succeeds', async () => {
      vi.spyOn(healthRepository, 'pingDatabase').mockResolvedValueOnce(true);

      const res = await app.request('/health/db');
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data).toEqual({ status: 'ok' });
    });

    it('returns 503 { status: "error" } when database ping fails (returns false)', async () => {
      vi.spyOn(healthRepository, 'pingDatabase').mockResolvedValueOnce(false);

      const res = await app.request('/health/db');
      expect(res.status).toBe(503);

      const data = await res.json();
      expect(data).toEqual({ status: 'error' });
    });

    it('returns 503 { status: "error" } when database ping throws timeout/error without internal details', async () => {
      vi.spyOn(healthRepository, 'pingDatabase').mockRejectedValueOnce(new Error('Connection timeout to postgres'));

      const res = await app.request('/health/db');
      expect(res.status).toBe(503);

      const data = await res.json();
      expect(data).toEqual({ status: 'error' });
      // Ensure internal DB error details are NOT leaked
      expect(JSON.stringify(data)).not.toContain('Connection timeout');
      expect(JSON.stringify(data)).not.toContain('postgres');
    });

    it('supports custom injected HealthRepository stub in createApp', async () => {
      const customStub = {
        pingDatabase: vi.fn().mockResolvedValue(true),
      };
      const customApp = createApp({ healthRepository: customStub });

      const res = await customApp.request('/health/db');
      expect(res.status).toBe(200);
      expect(customStub.pingDatabase).toHaveBeenCalled();
    });
  });
});
