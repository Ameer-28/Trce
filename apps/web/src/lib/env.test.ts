import { describe, expect, it } from 'vitest';
import { parseWebEnv } from './env';

describe('Web env validation', () => {
  it('succeeds with valid environment variables', () => {
    const valid = {
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_sample',
      NEXT_PUBLIC_API_URL: 'http://localhost:3001',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    };
    const parsed = parseWebEnv(valid);
    expect(parsed.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000');
  });

  it('fails when variables are missing', () => {
    expect(() => parseWebEnv({})).toThrow(/Environment validation failed/);
  });
});
