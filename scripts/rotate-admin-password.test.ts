import { describe, expect, it } from 'vitest';
import { FORBIDDEN_OLD_PASSWORD, validateAdminPassword } from './rotate-admin-password.js';

describe('R-191: rotate-admin-password validation', () => {
  it('throws an error if password is empty or whitespace', () => {
    expect(() => validateAdminPassword('')).toThrow(/wajib diisi/);
    expect(() => validateAdminPassword('   ')).toThrow(/wajib diisi/);
    expect(() => validateAdminPassword(undefined)).toThrow(/wajib diisi/);
  });

  it('throws an error if password is less than 16 characters', () => {
    expect(() => validateAdminPassword('ShortPass123!')).toThrow(/minimal 16 karakter/);
  });

  it('throws an error if password matches the old leaked password', () => {
    expect(() => validateAdminPassword(FORBIDDEN_OLD_PASSWORD)).toThrow(/tidak boleh menggunakan password lama/);
  });

  it('returns trimmed password when valid (>= 16 chars and not old password)', () => {
    const valid = 'TrceAdminStrongPass2026!#Secure';
    expect(validateAdminPassword(`  ${valid}  `)).toBe(valid);
  });
});
