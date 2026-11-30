import type { ErrorHandler } from 'hono';
import { AppError, type ErrorEnvelope } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { observability } from '../lib/observability.js';

export const errorHandler: ErrorHandler = (err, c) => {
  const requestId = c.get('requestId') || 'unknown';

  if (err instanceof AppError) {
    logger.warn('Handled application error', {
      requestId,
      code: err.code,
      message: err.message,
      status: err.status,
    });

    if (err.headers) {
      for (const [key, value] of Object.entries(err.headers)) {
        c.header(key, value);
      }
    }

    const response: ErrorEnvelope = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    return c.json(response, err.status);
  }

  // Unhandled error sent to centralized observability (T-208)
  observability.captureException(err, { requestId });

  const response: ErrorEnvelope = {
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Terjadi kesalahan internal pada server.',
    },
  };
  return c.json(response, 500);
};
