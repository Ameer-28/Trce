import { AppError } from './errors.js';
import { logger } from './logger.js';

export interface RpcRetryOptions {
  maxRetries?: number;
  minJitterMs?: number;
  maxJitterMs?: number;
}

const RETRIABLE_PG_CODES = new Set(['40P01', '40001']); // deadlock_detected, serialization_failure

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Wrapper eksekusi RPC dengan automatic retry pada kegagalan transient database (40P01 deadlock, 40001 serialization failure).
 * - Default: retry maks 2x dengan randomized jitter 25-75 ms.
 * - Jika retries habis: melempar AppError('TEMPORARILY_UNAVAILABLE', 503) dengan header Retry-After.
 */
export async function withRpcRetry<T>(
  operationName: string,
  fn: () => Promise<T>,
  options: RpcRetryOptions = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 2;
  const minJitterMs = options.minJitterMs ?? 25;
  const maxJitterMs = options.maxJitterMs ?? 75;

  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: unknown) {
      attempt++;
      const pgCode = (err as { code?: string })?.code;
      const isRetriable = pgCode && RETRIABLE_PG_CODES.has(pgCode);

      if (isRetriable && attempt <= maxRetries) {
        const jitter = Math.floor(Math.random() * (maxJitterMs - minJitterMs + 1)) + minJitterMs;
        logger.warn(`Retrying RPC ${operationName} after transient DB conflict (${pgCode})`, {
          attempt,
          maxRetries,
          jitterMs: jitter,
        });
        await sleep(jitter);
        continue;
      }

      if (isRetriable) {
        logger.error(`RPC ${operationName} exhausted ${maxRetries} retries due to persistent ${pgCode}`);
        throw new AppError(
          'TEMPORARILY_UNAVAILABLE',
          503,
          'Server sedang sibuk memproses transaksi konkuren. Silakan coba sesaat lagi.',
          { operation: operationName, code: pgCode },
          { 'Retry-After': '1' },
        );
      }

      throw err;
    }
  }
}
