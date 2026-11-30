# Riwayat Migrasi Basis Data Trce

Dokumen ini mencatat riwayat migrasi skema basis data PostgreSQL Supabase untuk proyek Trce.

## Konvensi Penomoran & Penjelasan Gap

File migrasi diberi prefiks nomor 4 digit (`0001_`, `0002_`, dst.) secara kronologis.

### Catatan Gap Nomor 0005 (`0005` sengaja ditiadakan)
- **Status:** File `0005_postgis_nearby_drop_points.sql` telah dihapus (APPROVAL: `APPROVE-REMOVE-0005`).
- **Alasan:**
  1. Draft awal 0005 memuat kolom `operator_id` pada kembalian `RETURNS TABLE` dari `fn_nearby_drop_points` yang berpotensi mengekspos ID internal petugas titik kumpul.
  2. Draft 0005 menggunakan `SECURITY DEFINER` yang tidak diperlukan untuk fungsi pencarian spasial berstatus `STABLE`, serta tidak secara eksplisit mengisolasi pemanggilan fungsi PostGIS ke skema `extensions.st_*`.
  3. Draft 0005 **tidak pernah diterapkan** ke database DEV (`<dev-sandbox-ref>`).
  4. Perbaikan PostGIS yang benar dan terisolasi telah diimplementasikan serta diterapkan ke DEV pada migrasi `0007_postgis_nearby_drop_points.sql`.
  5. Sesuai prinsip *immutability* dan audit riwayat, nomor 0005 sengaja dibiarkan lowong (gap) untuk menjaga konsistensi dengan log deployment DEV dan mencegah konflik urutan replay.

## Daftar Migrasi Aktif

| Nomor | File | Status DEV | Keterangan |
|---|---|---|---|
| 0001 | `0001_initial_schema.sql` | Diterapkan | Skema tabel inti, enum, RLS default deny-all, indeks. |
| 0002 | `0002_triggers_rls.sql` | Diterapkan | Trigger append-only `trg_custody_append_only`, auth profile sync. |
| 0003 | `0003_rpc_functions.sql` | Diterapkan | RPC inti: `fn_create_garment`, `fn_drop_off`, `fn_complete_transfer`. |
| 0004 | `0004_storage_bucket.sql` | Diterapkan | Konfigurasi bucket storage foto pakaian (`garment-photos`). |
| 0005 | *(Dihapus / Gap)* | Tidak diterapkan | Dihapus karena cacat desain; digantikan oleh 0007. |
| 0006 | `0006_accept_request_rpc.sql` | Diterapkan | RPC awal `fn_accept_request` (diperbaiki oleh 0009). |
| 0007 | `0007_postgis_nearby_drop_points.sql` | Diterapkan | PostGIS GIST index & `fn_nearby_drop_points` (`extensions.st_*`, STABLE). |
| 0008 | `0008_expire_reservations_rpc.sql` | Diterapkan | RPC `fn_expire_reservations` atomik & non-blocking (`SKIP LOCKED`, D8=B). |
| 0009 | `0009_accept_request_lock_order.sql` | Diterapkan | Hardening urutan kunci `fn_accept_request` (`listing -> garment -> requests`). |
| 0010 | *(Dihapus)* | Tidak diterapkan | Dihapus karena DEV sudah identik 100% dengan 0007. |
