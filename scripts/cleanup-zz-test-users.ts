import { supabaseAdmin } from '../apps/api/src/lib/supabase.js';

async function main() {
  const isExecute = process.argv.includes('--execute');

  console.log('===========================================================================');
  console.log(`CLEANUP ZZ_TEST AUTH USERS (${isExecute ? 'EXECUTION MODE' : 'DRY-RUN MODE (DEFAULT)'})`);
  console.log('===========================================================================');

  const { data, error } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (error) {
    console.error('Gagal mengambil daftar pengguna auth:', error);
    process.exit(1);
  }

  const allUsers = data?.users || [];
  const testUsers = allUsers.filter((u) => {
    const email = u.email || '';
    const name = (u.user_metadata?.display_name as string) || '';
    return email.startsWith('zz_test_') || name.startsWith('zz_test_');
  });

  console.log(`Total pengguna di auth.users: ${allUsers.length}`);
  console.log(`Total pengguna uji berprefiks 'zz_test_': ${testUsers.length}`);

  if (testUsers.length === 0) {
    console.log('Tidak ada pengguna uji yang perlu dihapus.');
    return;
  }

  console.log('\nDaftar pengguna uji yang terdeteksi:');
  for (const u of testUsers.slice(0, 15)) {
    console.log(` - ID: ${u.id} | Email: ${u.email} | Created: ${u.created_at}`);
  }
  if (testUsers.length > 15) {
    console.log(` ... dan ${testUsers.length - 15} pengguna lainnya.`);
  }

  if (!isExecute) {
    console.log('\n[DRY-RUN]: Tidak ada data yang dihapus. Jalankan dengan flag --execute untuk menghapus.');
    return;
  }

  console.log('\n[EXECUTION]: Menghapus pengguna uji...');
  let deletedCount = 0;
  for (const u of testUsers) {
    const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(u.id);
    if (delErr) {
      console.error(`Gagal menghapus ${u.email}:`, delErr.message);
    } else {
      deletedCount++;
    }
  }
  console.log(`Selesai: ${deletedCount}/${testUsers.length} pengguna berhasil dihapus.`);
}

main().catch(console.error);
