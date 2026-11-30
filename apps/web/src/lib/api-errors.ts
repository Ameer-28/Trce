import { ApiClientError } from './api-client';

export interface FriendlyErrorResult {
  message: string;
  retryAfterSeconds?: number;
}

/**
 * Memetakan error API/Jaringan ke pesan Bahasa Indonesia yang ramah pengguna
 * dan mengekstrak instruksi Retry-After jika server mengalami kesibukan konkuren (503).
 */
export function parseFriendlyError(
  err: unknown,
  fallbackMessage = 'Terjadi kesalahan sistem.',
): FriendlyErrorResult {
  if (err instanceof ApiClientError) {
    if (err.code === 'TEMPORARILY_UNAVAILABLE' || err.status === 503) {
      return {
        message: 'Server sedang sibuk, coba lagi beberapa saat.',
        retryAfterSeconds: 1,
      };
    }

    if (err.code === 'RATE_LIMITED' || err.status === 429) {
      return {
        message: 'Terlalu banyak permintaan. Silakan tunggu sejenak sebelum mencoba lagi.',
      };
    }

    if (err.code === 'CONFLICT' || err.code === 'INVALID_STATE' || err.status === 409) {
      return {
        message: err.message || 'Status data telah berubah. Silakan muat ulang halaman.',
      };
    }

    if (err.code === 'FORBIDDEN' || err.status === 403) {
      return {
        message: 'Anda tidak memiliki hak akses untuk tindakan ini.',
      };
    }

    if (err.code === 'UNAUTHORIZED' || err.status === 401) {
      return {
        message: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
      };
    }

    if (err.code === 'NOT_FOUND' || err.status === 404) {
      return {
        message: err.message || 'Data tidak ditemukan.',
      };
    }

    return {
      message: err.message || fallbackMessage,
    };
  }

  if (err instanceof Error) {
    return { message: err.message || fallbackMessage };
  }

  return { message: fallbackMessage };
}
