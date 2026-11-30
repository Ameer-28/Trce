import { describe, it, expect } from 'vitest';
import {
  extractSupabaseProjectRef,
  parseConfirmTargetArg,
  assertSafeSeedTarget,
} from './seed-guard.js';

describe('Seed Guard: assertSafeSeedTarget (7g)', () => {
  it('extracts project ref correctly from standard supabase URL', () => {
    expect(extractSupabaseProjectRef('https://xyz123project.supabase.co')).toBe('xyz123project');
    expect(extractSupabaseProjectRef('https://my-ref.supabase.co/rest/v1')).toBe('my-ref');
    expect(extractSupabaseProjectRef('invalid-url')).toBe(null);
    expect(extractSupabaseProjectRef(undefined)).toBe(null);
  });

  it('parses --confirm-target CLI argument with = and space', () => {
    expect(parseConfirmTargetArg(['node', 'script.js', '--confirm-target=my-prod-ref'])).toBe('my-prod-ref');
    expect(parseConfirmTargetArg(['node', 'script.js', '--confirm-target', 'my-prod-ref'])).toBe('my-prod-ref');
    expect(parseConfirmTargetArg(['node', 'script.js', '--other-flag'])).toBe(null);
  });

  it('throws error when SEED_ALLOWED_REF is not configured or empty', () => {
    expect(() =>
      assertSafeSeedTarget({
        seedAllowedRef: '',
        confirmTarget: 'my-ref',
        supabaseUrl: 'https://my-ref.supabase.co',
      }),
    ).toThrowError(/SEED_ALLOWED_REF belum diatur atau kosong/);
  });

  it('throws error when --confirm-target is omitted', () => {
    expect(() =>
      assertSafeSeedTarget({
        seedAllowedRef: 'my-ref',
        confirmTarget: undefined,
        argv: ['node', 'script.js'],
        supabaseUrl: 'https://my-ref.supabase.co',
      }),
    ).toThrowError(/Argumen CLI --confirm-target=<ref> wajib disertakan/);
  });

  it('throws error when --confirm-target does not match active SUPABASE_URL ref', () => {
    expect(() =>
      assertSafeSeedTarget({
        seedAllowedRef: 'real-ref',
        confirmTarget: 'wrong-ref',
        supabaseUrl: 'https://real-ref.supabase.co',
      }),
    ).toThrowError(/tidak cocok dengan project ref aktif dari SUPABASE_URL/);
  });

  it('throws error when active project ref does not match SEED_ALLOWED_REF', () => {
    expect(() =>
      assertSafeSeedTarget({
        seedAllowedRef: 'authorized-ref',
        confirmTarget: 'another-ref',
        supabaseUrl: 'https://another-ref.supabase.co',
      }),
    ).toThrowError(/tidak cocok dengan SEED_ALLOWED_REF/);
  });

  it('passes when SEED_ALLOWED_REF, --confirm-target, and active SUPABASE_URL are identical', () => {
    expect(() =>
      assertSafeSeedTarget({
        seedAllowedRef: 'prod-safe-ref',
        confirmTarget: 'prod-safe-ref',
        supabaseUrl: 'https://prod-safe-ref.supabase.co',
      }),
    ).not.toThrow();
  });
});
