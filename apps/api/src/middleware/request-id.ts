import type { MiddlewareHandler } from 'hono';

export const requestIdMiddleware: MiddlewareHandler = async (c, next) => {
  const incomingId = c.req.header('x-request-id');
  const requestId = incomingId && incomingId.length <= 64 ? incomingId : crypto.randomUUID();

  c.set('requestId', requestId);
  await next();
  c.header('x-request-id', requestId);
};
