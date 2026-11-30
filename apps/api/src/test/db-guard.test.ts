import { describe, expect, it } from 'vitest';
import { assertSafeTestDatabase, extractSupabaseProjectRef } from './db-guard.js';

describe('assertSafeTestDatabase Sandbox Guard (Langkah 2 · D10)', () => {
  it('correctly extracts project ref from Supabase URL', () => {
    expect(extractSupabaseProjectRef('https://sandbox-dev-ref.supabase.co')).toBe('sandbox-dev-ref');
    expect(extractSupabaseProjectRef('https://my-project-123.supabase.co/rest/v1')).toBe('my-project-123');
    expect(extractSupabaseProjectRef(undefined)).toBeNull();
    expect(extractSupabaseProjectRef('')).toBeNull();
    expect(extractSupabaseProjectRef('invalid-url')).toBeNull();
  });

  it('rejects when RUN_DB_TESTS is not "1"', () => {
    expect(() =>
      assertSafeTestDatabase({
        runDbTests: '0',
        allowedRef: 'sandbox-dev-ref',
        supabaseUrl: 'https://sandbox-dev-ref.supabase.co',
      }),
    ).toThrow('RUN_DB_TESTS harus bernilai "1"');

    expect(() =>
      assertSafeTestDatabase({
        runDbTests: undefined,
        allowedRef: 'sandbox-dev-ref',
        supabaseUrl: 'https://sandbox-dev-ref.supabase.co',
      }),
    ).toThrow('RUN_DB_TESTS harus bernilai "1"');
  });

  it('rejects when DB_TEST_ALLOWED_REF is empty or whitespace', () => {
    expect(() =>
      assertSafeTestDatabase({
        runDbTests: '1',
        allowedRef: '',
        supabaseUrl: 'https://sandbox-dev-ref.supabase.co',
      }),
    ).toThrow('DB_TEST_ALLOWED_REF belum diatur atau kosong');

    expect(() =>
      assertSafeTestDatabase({
        runDbTests: '1',
        allowedRef: '   ',
        supabaseUrl: 'https://sandbox-dev-ref.supabase.co',
      }),
    ).toThrow('DB_TEST_ALLOWED_REF belum diatur atau kosong');
  });

  it('rejects when SUPABASE_URL is invalid or missing ref', () => {
    expect(() =>
      assertSafeTestDatabase({
        runDbTests: '1',
        allowedRef: 'sandbox-dev-ref',
        supabaseUrl: '',
      }),
    ).toThrow('SUPABASE_URL tidak valid');
  });

  it('rejects when active SUPABASE_URL ref does not match DB_TEST_ALLOWED_REF (prevent production leak)', () => {
    expect(() =>
      assertSafeTestDatabase({
        runDbTests: '1',
        allowedRef: 'sandbox-dev-ref',
        supabaseUrl: 'https://production-ref-xyz.supabase.co',
      }),
    ).toThrow('tidak cocok dengan DB_TEST_ALLOWED_REF');
  });

  it('succeeds silently when RUN_DB_TESTS="1" and ref matches DB_TEST_ALLOWED_REF', () => {
    expect(() =>
      assertSafeTestDatabase({
        runDbTests: '1',
        allowedRef: 'sandbox-dev-ref',
        supabaseUrl: 'https://sandbox-dev-ref.supabase.co',
      }),
    ).not.toThrow();
  });
});
