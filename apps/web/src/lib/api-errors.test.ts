import { describe, expect, it } from 'vitest';
import { ApiClientError } from './api-client';
import { parseFriendlyError } from './api-errors';

describe('parseFriendlyError', () => {
  it('maps TEMPORARILY_UNAVAILABLE (503) to friendly busy message with retryAfterSeconds', () => {
    const err = new ApiClientError('Server error', 'TEMPORARILY_UNAVAILABLE', 503);
    const result = parseFriendlyError(err);
    expect(result.message).toBe('Server sedang sibuk, coba lagi beberapa saat.');
    expect(result.retryAfterSeconds).toBe(1);
  });

  it('maps RATE_LIMITED (429) to friendly rate limit message', () => {
    const err = new ApiClientError('Rate limit exceeded', 'RATE_LIMITED', 429);
    const result = parseFriendlyError(err);
    expect(result.message).toContain('Terlalu banyak permintaan');
  });

  it('maps CONFLICT and INVALID_STATE (409) to state mismatch message', () => {
    const err1 = new ApiClientError('Pakaian sudah tidak valid', 'CONFLICT', 409);
    expect(parseFriendlyError(err1).message).toBe('Pakaian sudah tidak valid');

    const err2 = new ApiClientError('', 'INVALID_STATE', 409);
    expect(parseFriendlyError(err2).message).toContain('Status data telah berubah');
  });

  it('maps UNAUTHORIZED (401) and FORBIDDEN (403)', () => {
    const err401 = new ApiClientError('Unauthorized', 'UNAUTHORIZED', 401);
    expect(parseFriendlyError(err401).message).toContain('Sesi Anda telah berakhir');

    const err403 = new ApiClientError('Forbidden', 'FORBIDDEN', 403);
    expect(parseFriendlyError(err403).message).toContain('tidak memiliki hak akses');
  });

  it('handles generic errors with fallback', () => {
    const err = new Error('Network error');
    expect(parseFriendlyError(err).message).toBe('Network error');

    expect(parseFriendlyError('unknown').message).toBe('Terjadi kesalahan sistem.');
  });
});
