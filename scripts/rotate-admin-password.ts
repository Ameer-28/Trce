import process from 'node:process';
import path from 'node:path';
import fs from 'node:fs';

// Load .env automatically if running
if (typeof process.loadEnvFile === 'function') {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), 'apps/api/.env'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      try {
        process.loadEnvFile(candidate);
        break;
      } catch {
        // Abaikan kegagalan load env kandidat
      }
    }
  }
}

export const DEMO_ADMIN_USER_ID = '33333333-3333-3333-3333-333333333333';
export const FORBIDDEN_OLD_PASSWORD = 'DemoUser123!';

export function validateAdminPassword(password: string | undefined | null): string {
  if (!password || password.trim() === '') {
    throw new Error('DEMO_ADMIN_PASSWORD wajib diisi.');
  }

  const trimmed = password.trim();

  if (trimmed === FORBIDDEN_OLD_PASSWORD) {
    throw new Error('DEMO_ADMIN_PASSWORD tidak boleh menggunakan password lama yang pernah bocor ("DemoUser123!").');
  }

  if (trimmed.length < 16) {
    throw new Error('DEMO_ADMIN_PASSWORD minimal 16 karakter.');
  }

  return trimmed;
}

export async function rotateAdminPassword(): Promise<void> {
  const newPassword = validateAdminPassword(process.env.DEMO_ADMIN_PASSWORD);

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error('SUPABASE_URL dan SUPABASE_SECRET_KEY wajib diset di lingkungan.');
  }

  const { createClient } = await import('@supabase/supabase-js');

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data, error } = await supabase.auth.admin.updateUserById(DEMO_ADMIN_USER_ID, {
    password: newPassword,
  });

  if (error) {
    throw new Error(`Gagal memperbarui password admin demo: ${error.message}`);
  }

  if (!data.user) {
    throw new Error(`Pengguna admin demo dengan ID ${DEMO_ADMIN_USER_ID} tidak ditemukan.`);
  }

  // JANGAN PERNAH MENCETAK PASSWORD KE LOG ATAU KONSOL
  console.log(`✓ Password akun admin demo (${data.user.email} / ID: ${DEMO_ADMIN_USER_ID}) berhasil diperbarui.`);
}

if (process.argv[1] && process.argv[1].endsWith('rotate-admin-password.ts')) {
  rotateAdminPassword().catch((err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`✗ Error: ${msg}`);
    process.exit(1);
  });
}
