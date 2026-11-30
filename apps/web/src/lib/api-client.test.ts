import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, downloadBlob, ApiClientError } from './api-client.js';

describe('API Client & downloadBlob (B1-1)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('apiClient', () => {
    it('returns json payload on 200 OK', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { id: 'test-1' } }),
      } as unknown as Response);

      const result = await apiClient<{ success: boolean; data: { id: string } }>('/test-endpoint');
      expect(result).toEqual({ success: true, data: { id: 'test-1' } });
    });

    it('attaches Bearer token when token is passed directly', async () => {
      let capturedHeaders: Headers | undefined;
      globalThis.fetch = vi.fn().mockImplementation((_url, init) => {
        capturedHeaders = new Headers(init.headers);
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ data: 'ok' }),
        } as unknown as Response);
      });

      await apiClient('/test-auth', {}, 'my-test-token-123');
      expect(capturedHeaders?.get('Authorization')).toBe('Bearer my-test-token-123');
    });

    it('throws ApiClientError on HTTP error with API error envelope', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({
          error: {
            code: 'INVALID_STATE',
            message: 'Item already processed',
            details: { field: 'status' },
          },
        }),
      } as unknown as Response);

      await expect(apiClient('/test-error')).rejects.toThrow(ApiClientError);
      try {
        await apiClient('/test-error');
      } catch (err) {
        expect(err).toBeInstanceOf(ApiClientError);
        const apiErr = err as ApiClientError;
        expect(apiErr.code).toBe('INVALID_STATE');
        expect(apiErr.status).toBe(409);
        expect(apiErr.message).toBe('Item already processed');
      }
    });
  });

  describe('downloadBlob', () => {
    it('returns Blob on successful 200 download', async () => {
      const mockBlob = new Blob(['col1,col2\nval1,val2'], { type: 'text/csv' });
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        blob: async () => mockBlob,
      } as unknown as Response);

      const blob = await downloadBlob('/v1/collector/batches/123/export-csv');
      expect(blob).toBeInstanceOf(Blob);
      const text = await blob.text();
      expect(text).toBe('col1,col2\nval1,val2');
    });

    it('attaches Bearer token in headers for authenticated download', async () => {
      let capturedHeaders: Headers | undefined;
      const mockBlob = new Blob(['data']);
      globalThis.fetch = vi.fn().mockImplementation((_url, init) => {
        capturedHeaders = new Headers(init.headers);
        return Promise.resolve({
          ok: true,
          status: 200,
          blob: async () => mockBlob,
        } as unknown as Response);
      });

      await downloadBlob('/v1/export', {}, 'token-abc');
      expect(capturedHeaders?.get('Authorization')).toBe('Bearer token-abc');
    });

    it('throws ApiClientError and does NOT retry on 4xx error (e.g. 403 Forbidden)', async () => {
      const fetchSpy = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({
          error: {
            code: 'FORBIDDEN',
            message: 'Akses ditolak ke manifest batch ini',
          },
        }),
      } as unknown as Response);
      globalThis.fetch = fetchSpy;

      await expect(downloadBlob('/v1/export', { maxRetries: 2, retryDelayMs: 10 })).rejects.toThrow(
        ApiClientError,
      );

      // Should not retry 4xx errors
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('retries on 500 server error and succeeds on subsequent attempt', async () => {
      const mockBlob = new Blob(['recovered']);
      const fetchSpy = vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({
            error: { code: 'INTERNAL_ERROR', message: 'Temporary failure' },
          }),
        } as unknown as Response)
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          blob: async () => mockBlob,
        } as unknown as Response);

      globalThis.fetch = fetchSpy;

      const blob = await downloadBlob('/v1/export', { maxRetries: 2, retryDelayMs: 10 });
      expect(blob).toBeInstanceOf(Blob);
      expect(await blob.text()).toBe('recovered');
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
  });
});
