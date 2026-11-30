import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { z } from 'zod';

// Load .env automatically in Node 24 if running
if (typeof process.loadEnvFile === 'function') {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), 'apps/api/.env'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      try {
        process.loadEnvFile(candidate);
        break;
      } catch (err: unknown) {
        const error = err as { code?: string };
        if (error.code !== 'ENOENT') {
          throw err;
        }
      }
    }
  }
}

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  ALLOWED_ORIGINS: z.string().default('http://localhost:3000'),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
  SUPABASE_JWKS_URL: z.string().url().optional(),
  SUPABASE_JWT_ISSUER: z.string().url().optional(),
  HANDOVER_TOKEN_PEPPER: z.string().min(16),
  CRON_SECRET: z.string().min(16).default('sample_cron_secret_min_16_chars'),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('noreply@trce.id'),
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(1).default(1),
  DB_TEST_ALLOWED_REF: z.string().optional(),
});

export function parseEnv(source: Record<string, string | undefined> = process.env) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
    throw new Error(`Environment validation failed for @trce/api: ${issues}`);
  }

  const data = result.data;
  return {
    ...data,
    SUPABASE_JWKS_URL: data.SUPABASE_JWKS_URL || `${data.SUPABASE_URL}/auth/v1/.well-known/jwks.json`,
    SUPABASE_JWT_ISSUER: data.SUPABASE_JWT_ISSUER || `${data.SUPABASE_URL}/auth/v1`,
    ALLOWED_ORIGINS_ARRAY: data.ALLOWED_ORIGINS.split(',').map((o) => o.trim()),
  };
}

export const env = parseEnv(process.env);

export type Env = ReturnType<typeof parseEnv>;
