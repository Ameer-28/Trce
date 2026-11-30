/**
 * Trce — Seeder Safety Target Guard (Langkah 7 · 7g)
 *
 * Memisahkan perlindungan seeding dari guard tes (DB_TEST_ALLOWED_REF).
 * Mencegah mutasi / penimpaan data produksi atau basis data yang salah secara tidak sengaja.
 *
 * Persyaratan:
 * 1. SEED_ALLOWED_REF harus diatur di environment dan tidak kosong.
 * 2. Argumen CLI `--confirm-target=<ref>` wajib disertakan saat menjalankan script seed.
 * 3. Nilai `--confirm-target`, ref aktif dari SUPABASE_URL, dan SEED_ALLOWED_REF harus identik.
 * 4. DB_TEST_ALLOWED_REF secara tegas TIDAK BOLEH digunakan untuk otorisasi seeding.
 */

export function extractSupabaseProjectRef(urlStr?: string): string | null {
  if (!urlStr) return null;
  try {
    const url = new URL(urlStr);
    const hostParts = url.hostname.split('.');
    return hostParts[0] || null;
  } catch {
    return null;
  }
}

export function parseConfirmTargetArg(argv: string[] = process.argv): string | null {
  for (const arg of argv) {
    if (arg.startsWith('--confirm-target=')) {
      return arg.split('=')[1]?.trim() || null;
    }
  }
  const idx = argv.indexOf('--confirm-target');
  if (idx !== -1 && idx + 1 < argv.length) {
    return argv[idx + 1]?.trim() || null;
  }
  return null;
}

export interface AssertSafeSeedTargetOptions {
  seedAllowedRef?: string;
  confirmTarget?: string;
  argv?: string[];
  supabaseUrl?: string;
}

export function assertSafeSeedTarget(options?: AssertSafeSeedTargetOptions): void {
  const rawAllowedRef = options?.seedAllowedRef ?? process.env.SEED_ALLOWED_REF;
  const allowedRef = rawAllowedRef?.replace(/^["']|["']$/g, '').trim();

  if (!allowedRef || allowedRef.length === 0) {
    throw new Error(
      'Eksekusi seeding ditolak: Variabel lingkungan SEED_ALLOWED_REF belum diatur atau kosong. ' +
        'Guard tes (DB_TEST_ALLOWED_REF) tidak dapat digunakan untuk seeding!',
    );
  }

  const confirmTarget =
    options?.confirmTarget ?? parseConfirmTargetArg(options?.argv ?? process.argv);

  if (!confirmTarget || confirmTarget.length === 0) {
    throw new Error(
      'Eksekusi seeding ditolak: Argumen CLI --confirm-target=<ref> wajib disertakan untuk mengonfirmasi target database secara eksplisit.',
    );
  }

  const supabaseUrl = options?.supabaseUrl ?? process.env.SUPABASE_URL;
  const currentRef = extractSupabaseProjectRef(supabaseUrl);

  if (!currentRef) {
    throw new Error(
      'Eksekusi seeding ditolak: SUPABASE_URL tidak valid atau project ref tidak dapat diekstrak.',
    );
  }

  if (confirmTarget !== currentRef) {
    throw new Error(
      `Eksekusi seeding ditolak: Argumen CLI --confirm-target ("${confirmTarget}") tidak cocok dengan project ref aktif dari SUPABASE_URL ("${currentRef}").`,
    );
  }

  if (currentRef !== allowedRef) {
    throw new Error(
      `Eksekusi seeding ditolak: Project ref aktif ("${currentRef}") tidak cocok dengan SEED_ALLOWED_REF ("${allowedRef}"). Mencegah seeding ke database yang salah!`,
    );
  }
}
