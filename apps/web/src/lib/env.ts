import { z } from 'zod';

const webEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_API_URL: z.string().url(),
  NEXT_PUBLIC_SITE_URL: z.string().url(),
});

export function parseWebEnv(
  source: Record<string, string | undefined> = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  },
) {
  const result = webEnvSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
    throw new Error(`Environment validation failed for @trce/web: ${issues}`);
  }

  return result.data;
}

export const env =
  process.env.NODE_ENV === 'test'
    ? parseWebEnv({
        NEXT_PUBLIC_SUPABASE_URL: 'https://sample-test.supabase.co',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_mock_key',
        NEXT_PUBLIC_API_URL: 'http://localhost:3001',
        NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
      })
    : parseWebEnv({
        NEXT_PUBLIC_SUPABASE_URL:
          process.env.NEXT_PUBLIC_SUPABASE_URL ||
          (process.env.NEXT_PHASE === 'phase-production-build'
            ? 'https://sample-test.supabase.co'
            : undefined),
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          (process.env.NEXT_PHASE === 'phase-production-build'
            ? 'sb_publishable_dummy'
            : undefined),
        NEXT_PUBLIC_API_URL:
          process.env.NEXT_PUBLIC_API_URL ||
          (process.env.NEXT_PHASE === 'phase-production-build'
            ? 'http://localhost:3001'
            : undefined),
        NEXT_PUBLIC_SITE_URL:
          process.env.NEXT_PUBLIC_SITE_URL ||
          (process.env.NEXT_PHASE === 'phase-production-build'
            ? 'http://localhost:3000'
            : undefined),
      });

export type WebEnv = ReturnType<typeof parseWebEnv>;
