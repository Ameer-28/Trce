import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { ZodType } from 'zod';
import { AppError } from './errors.js';

/**
 * Standard validation hook for @hono/zod-validator.
 * Throws consistent AppError with code VALIDATION_ERROR and status 400.
 */
export function validationHook(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  if (!result.success && result.error) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      result.error.issues[0]?.message || 'Data validasi tidak valid.',
      result.error.issues,
    );
  }
}

/**
 * Convenience wrapper combining zValidator with standard validationHook.
 */
export function validate<Target extends keyof ValidationTargets, T extends ZodType>(
  target: Target,
  schema: T,
) {
  return zValidator(target, schema, validationHook);
}
