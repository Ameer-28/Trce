import type { ContentfulStatusCode } from 'hono/utils/http-status';

export interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class AppError extends Error {
  public readonly code: string;
  public readonly status: ContentfulStatusCode;
  public readonly details?: unknown;
  public readonly headers?: Record<string, string>;

  constructor(
    code: string,
    status: ContentfulStatusCode,
    message: string,
    details?: unknown,
    headers?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.headers = headers;
  }
}
