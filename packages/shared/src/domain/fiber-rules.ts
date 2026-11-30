import type { FiberType } from '../enums';

/**
 * Ambang batas persentase fraksi serat murni (mengikuti standar industri Fibersort).
 */
export const FIBER_PURE_THRESHOLD = 95;

/**
 * Keluarga serat selulosa yang dapat didaur ulang bersama (MVP).
 */
export const CELLULOSE_FIBERS: readonly FiberType[] = ['cotton', 'linen', 'viscose'] as const;

/**
 * Serat sintetis polimerik (harus tunggal >= 95% untuk daur ulang murni; polimer berbeda = blend).
 */
export const SYNTHETIC_FIBERS: readonly FiberType[] = ['polyester', 'nylon', 'acrylic'] as const;

/**
 * Serat alami hewani / serat lainnya.
 */
export const OTHER_PURE_FIBERS: readonly FiberType[] = ['wool', 'other'] as const;

/**
 * Serat elastis yang membuat daur ulang mekanis terganggu (berapa pun persentasenya -> blend).
 */
export const SENSITIVE_BLENDING_FIBERS: readonly FiberType[] = ['elastane'] as const;
