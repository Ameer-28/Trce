import { describe, expect, it, vi } from 'vitest';
import { AppError } from './errors.js';
import { withRpcRetry } from './rpc-retry.js';

describe('withRpcRetry', () => {
  it('returns result immediately on successful execution', async () => {
    const fn = vi.fn().mockResolvedValue('ok');
    const result = await withRpcRetry('test-op', fn);
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries on 40P01 deadlock and succeeds on second attempt', async () => {
    const deadlockErr = { code: '40P01', message: 'deadlock detected' };
    const fn = vi
      .fn()
      .mockRejectedValueOnce(deadlockErr)
      .mockResolvedValueOnce('recovered');

    const result = await withRpcRetry('test-deadlock', fn, { minJitterMs: 1, maxJitterMs: 5 });
    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('retries on 40001 serialization failure and succeeds on third attempt', async () => {
    const serializationErr = { code: '40001', message: 'serialization failure' };
    const fn = vi
      .fn()
      .mockRejectedValueOnce(serializationErr)
      .mockRejectedValueOnce(serializationErr)
      .mockResolvedValueOnce('success');

    const result = await withRpcRetry('test-serial', fn, { maxRetries: 2, minJitterMs: 1, maxJitterMs: 5 });
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws AppError 503 TEMPORARILY_UNAVAILABLE when retries are exhausted', async () => {
    const deadlockErr = { code: '40P01', message: 'deadlock detected' };
    const fn = vi.fn().mockRejectedValue(deadlockErr);

    await expect(
      withRpcRetry('test-exhausted', fn, { maxRetries: 2, minJitterMs: 1, maxJitterMs: 5 }),
    ).rejects.toThrow(AppError);

    try {
      await withRpcRetry('test-exhausted', fn, { maxRetries: 2, minJitterMs: 1, maxJitterMs: 5 });
    } catch (err: unknown) {
      const appErr = err as AppError;
      expect(appErr.code).toBe('TEMPORARILY_UNAVAILABLE');
      expect(appErr.status).toBe(503);
      expect(appErr.headers).toEqual({ 'Retry-After': '1' });
    }
  });

  it('does not retry non-retriable errors (e.g. 23505 unique violation)', async () => {
    const uniqueErr = { code: '23505', message: 'duplicate key' };
    const fn = vi.fn().mockRejectedValue(uniqueErr);

    await expect(withRpcRetry('test-unique', fn)).rejects.toEqual(uniqueErr);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
