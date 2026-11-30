import { describe, expect, it, vi } from 'vitest';
import {
  CROCKFORD_ALPHABET,
  generatePublicCode,
  generateUniquePublicCode,
  isValidPublicCode,
  PUBLIC_CODE_REGEX,
} from './public-code';

describe('public-code generator (FR-010 / T-030)', () => {
  it('generates a valid public code matching TR-XXXXXXXX format', () => {
    const code = generatePublicCode();
    expect(code).toMatch(PUBLIC_CODE_REGEX);
    expect(code.startsWith('TR-')).toBe(true);
    expect(code.length).toBe(11); // 'TR-' (3) + 8 chars = 11
  });

  it('generates only valid Crockford Base32 characters', () => {
    for (let i = 0; i < 50; i++) {
      const code = generatePublicCode();
      const payload = code.slice(3);
      for (const char of payload) {
        expect(CROCKFORD_ALPHABET).toContain(char);
      }
    }
  });

  it('never contains ambiguous characters (I, L, O, U)', () => {
    for (let i = 0; i < 100; i++) {
      const code = generatePublicCode();
      expect(code).not.toMatch(/[ILOU]/);
    }
  });

  it('generates unique codes across multiple iterations', () => {
    const generated = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const code = generatePublicCode();
      expect(generated.has(code)).toBe(false);
      generated.add(code);
    }
  });

  describe('isValidPublicCode', () => {
    it('returns true for valid codes', () => {
      expect(isValidPublicCode('TR-01234567')).toBe(true);
      expect(isValidPublicCode('TR-ABCDEFGH')).toBe(true);
      expect(isValidPublicCode('TR-JKMNPQRS')).toBe(true);
      expect(isValidPublicCode('TR-TVWXYZ01')).toBe(true);
    });

    it('returns false for invalid codes or characters', () => {
      expect(isValidPublicCode('TR-0123456I')).toBe(false); // contains I
      expect(isValidPublicCode('TR-0123456L')).toBe(false); // contains L
      expect(isValidPublicCode('TR-0123456O')).toBe(false); // contains O
      expect(isValidPublicCode('TR-0123456U')).toBe(false); // contains U
      expect(isValidPublicCode('JL-01234567')).toBe(false); // wrong prefix
      expect(isValidPublicCode('TR-1234')).toBe(false); // too short
      expect(isValidPublicCode('TR-123456789')).toBe(false); // too long
      expect(isValidPublicCode(null as unknown as string)).toBe(false);
      expect(isValidPublicCode(undefined as unknown as string)).toBe(false);
    });
  });

  describe('generateUniquePublicCode', () => {
    it('returns candidate directly on first attempt if no collision', async () => {
      const existsMock = vi.fn().mockResolvedValue(false);
      const code = await generateUniquePublicCode(existsMock);

      expect(isValidPublicCode(code)).toBe(true);
      expect(existsMock).toHaveBeenCalledTimes(1);
    });

    it('retries when collision occurs and returns on next attempt', async () => {
      const existsMock = vi
        .fn()
        .mockResolvedValueOnce(true) // first attempt collision
        .mockResolvedValueOnce(false); // second attempt available

      const code = await generateUniquePublicCode(existsMock, 3);
      expect(isValidPublicCode(code)).toBe(true);
      expect(existsMock).toHaveBeenCalledTimes(2);
    });

    it('throws error when collisions exceed maxRetries', async () => {
      const existsMock = vi.fn().mockResolvedValue(true); // always collides

      await expect(generateUniquePublicCode(existsMock, 3)).rejects.toThrow(
        'Gagal menghasilkan kode publik unik setelah 3 percobaan',
      );
      expect(existsMock).toHaveBeenCalledTimes(3);
    });
  });
});
