import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.js';

describe('API env validation', () => {
  it('succeeds with valid environment variables', () => {
    const valid = {
      PORT: '4000',
      NODE_ENV: 'test',
      LOG_LEVEL: 'info',
      ALLOWED_ORIGINS: 'https://trce.vercel.app',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_sample',
      HANDOVER_TOKEN_PEPPER: 'pepper_secret_minimum_16_characters',
    };
    const parsed = parseEnv(valid);
    expect(parsed.PORT).toBe(4000);
    expect(parsed.TRUSTED_PROXY_HOPS).toBe(1);
    expect(parsed.ALLOWED_ORIGINS_ARRAY).toEqual(['https://trce.vercel.app']);
  });

  it('parses custom TRUSTED_PROXY_HOPS correctly', () => {
    const valid = {
      PORT: '4000',
      NODE_ENV: 'test',
      LOG_LEVEL: 'info',
      ALLOWED_ORIGINS: 'https://trce.vercel.app',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SECRET_KEY: 'sb_secret_sample',
      HANDOVER_TOKEN_PEPPER: 'pepper_secret_minimum_16_characters',
      TRUSTED_PROXY_HOPS: '2',
    };
    const parsed = parseEnv(valid);
    expect(parsed.TRUSTED_PROXY_HOPS).toBe(2);
  });

  it('fails when mandatory variables are missing', () => {
    expect(() => parseEnv({})).toThrow(/Environment validation failed/);
  });

  it('fails when SUPABASE_URL is not a valid URL', () => {
    expect(() =>
      parseEnv({
        PORT: '4000',
        SUPABASE_URL: 'not-a-url',
        SUPABASE_SECRET_KEY: 'sb_secret_sample',
        HANDOVER_TOKEN_PEPPER: 'pepper_secret_minimum_16_characters',
      }),
    ).toThrow();
  });
});
