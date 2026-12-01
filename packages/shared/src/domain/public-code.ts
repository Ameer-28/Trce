/**
 * Alfabet Crockford Base32 (32 karakter, tanpa I, L, O, U).
 */
export const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ' as const;

/**
 * Panjang token Crockford base32 (8 karakter).
 */
export const PUBLIC_CODE_LENGTH = 8;

/**
 * Format regex standar kode publik pakaian Trce: `TR-XXXXXXXX`
 */
export const PUBLIC_CODE_REGEX = /^TR-[0-9A-HJKMNP-TV-Z]{8}$/;

/**
 * Menghasilkan kode publik acak yang aman secara kriptografis menggunakan Crockford Base32.
 * Menghasilkan 40 bit entropi (sekitar 1,1 triliun kombinasi).
 *
 * @returns String kode publik dengan format `TR-XXXXXXXX`
 */
export function generatePublicCode(): string {
  // Use standard Web Crypto CSPRNG (available in Node.js 24 & browsers) so client bundles never pull node:crypto polyfills.
  const bytes = new Uint8Array(5); // 5 bytes = 40 bits
  globalThis.crypto.getRandomValues(bytes);
  let num = 0n;
  for (const byte of bytes) {
    num = (num << 8n) | BigInt(byte);
  }

  let code = '';
  for (let i = 0; i < PUBLIC_CODE_LENGTH; i++) {
    const shift = BigInt(35 - i * 5);
    const index = Number((num >> shift) & 0x1fn);
    code += CROCKFORD_ALPHABET[index];
  }

  return `TR-${code}`;
}

/**
 * Memvalidasi apakah sebuah string merupakan format kode publik pakaian Trce yang valid.
 *
 * @param code Kode publik yang akan diuji
 * @returns boolean
 */
export function isValidPublicCode(code: string): boolean {
  if (typeof code !== 'string') return false;
  return PUBLIC_CODE_REGEX.test(code.trim().toUpperCase());
}

/**
 * Menghasilkan kode publik unik dengan mekanisme percobaan ulang (retry) jika terjadi tabrakan (collision).
 *
 * @param existsFn Fungsi async pemeriksa keberadaan kode di database
 * @param maxRetries Jumlah maksimal percobaan ulang (default: 3)
 * @returns Kode publik unik
 */
export async function generateUniquePublicCode(
  existsFn: (code: string) => Promise<boolean>,
  maxRetries = 3,
): Promise<string> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const candidate = generatePublicCode();
    const exists = await existsFn(candidate);
    if (!exists) {
      return candidate;
    }
  }

  throw new Error(
    `Gagal menghasilkan kode publik unik setelah ${maxRetries} percobaan. Silakan coba kembali.`,
  );
}
