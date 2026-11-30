/**
 * Trce — Integration Test Database Sandbox Guard (Langkah 2 · D10)
 *
 * Mencegah eksekusi tes integrasi terhadap basis data yang salah atau basis data produksi.
 * Memastikan tes database hanya dapat berjalan jika:
 * 1. RUN_DB_TESTS === '1'
 * 2. DB_TEST_ALLOWED_REF terisi (tidak kosong)
 * 3. Project ref dari SUPABASE_URL cocok persis dengan DB_TEST_ALLOWED_REF
 */

export function extractSupabaseProjectRef(urlStr?: string): string | null {
  if (!urlStr) return null;
  try {
    const url = new URL(urlStr);
    const hostParts = url.hostname.split('.');
    return hostParts[0] || null;
  } catch {
    // Handled: returns null when string is not a valid URL
    return null;
  }
}

export interface AssertSafeTestDatabaseOptions {
  runDbTests?: string;
  allowedRef?: string;
  supabaseUrl?: string;
}

export function assertSafeTestDatabase(options?: AssertSafeTestDatabaseOptions): void {
  const runDbTests = options?.runDbTests ?? process.env.RUN_DB_TESTS;
  if (runDbTests !== '1') {
    throw new Error('Eksekusi tes database ditolak: $env:RUN_DB_TESTS harus bernilai "1".');
  }

  const rawAllowedRef = options?.allowedRef ?? process.env.DB_TEST_ALLOWED_REF;
  const allowedRef = rawAllowedRef?.replace(/^["']|["']$/g, '').trim();
  if (!allowedRef || allowedRef.length === 0) {
    throw new Error('Eksekusi tes database ditolak: $env:DB_TEST_ALLOWED_REF belum diatur atau kosong.');
  }

  const supabaseUrl = options?.supabaseUrl ?? process.env.SUPABASE_URL;
  const currentRef = extractSupabaseProjectRef(supabaseUrl);
  if (!currentRef) {
    throw new Error('Eksekusi tes database ditolak: SUPABASE_URL tidak valid atau project ref tidak dapat diekstrak.');
  }

  if (currentRef !== allowedRef) {
    throw new Error(
      `Eksekusi tes database ditolak: project ref aktif ("${currentRef}") tidak cocok dengan DB_TEST_ALLOWED_REF ("${allowedRef}"). Mencegah kebocoran data uji ke database produksi!`,
    );
  }
}
