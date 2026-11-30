# Skrip Audit dan Verifikasi Khusus Trce (scripts/audit/)

Direktori ini berisi skrip verifikasi sekali-pakai dan utilitas audit berkala untuk memverifikasi kebenaran implementasi basis data, konkurensi, dan presisi geodesik.

---

## 1. Daftar Skrip dan Fungsinya

| File | Fungsi & Tujuan | Pengamanan & Guard |
|---|---|---|
| `count-zz-residues.ts` | Mengukur jumlah baris residu uji berprefiks `zz_test_` pada 11 tabel basis data DEV. Digunakan dalam verifikasi Zero-Residu (X1 & X2). | Read-only. Hanya menghitung jumlah baris tanpa mutasi. |
| `verify-postgis-vs-haversine.ts` | Mengukur deviasi jarak geodesik mentah (float unrounded) dari PostGIS WGS84 pada 25 pasangan koordinat nyata di DKI Jakarta dibandingkan fungsi `calculateDistanceKm` (@trce/shared). | Read-only. Menulis hasil pengukuran ke `docs/postgis-vs-haversine.md`. |
| `verify-rpc-0009.ts` | Stress test verifikasi perbaikan deadlock 0009: mengeksekusi 100 iterasi x 3 request konkuren per iterasi untuk membuktikan tidak ada deadlock `40P01`. | Dilindungi oleh `assertSafeTestDatabase()`. Mengharuskan `$env:RUN_DB_TESTS="1"` dan ref sandbox yang cocok. Membersihkan sendiri data ujinya setelah pengujian selesai. |
| `check-file-sizes.ts` | Mengaudit batas jumlah baris kode pada API service (<= 300 baris) dan shared UI component (<= 200 baris) sesuai AGENTS.md, serta melaporkan komponen fitur yang melebihi batas advisory. | Read-only statis filesystem. Keluar dengan kode 0 jika patuh, 1 jika melanggar batas ketat. |

---

## 2. Cara Menjalankan

Semua skrip audit dijalankan melalui runner TypeScript di workspace `@trce/api`:

```powershell
# 1. Audit Residu Basis Data DEV
pnpm --filter @trce/api exec tsx ../../scripts/audit/count-zz-residues.ts

# 2. Verifikasi Presisi Geodesik PostGIS vs Haversine (25 Titik)
pnpm --filter @trce/api exec tsx ../../scripts/audit/verify-postgis-vs-haversine.ts

# 3. Stress Test Konkurensi RPC 0009 (Memerlukan Guard DEV Sandbox)
$env:RUN_DB_TESTS="1"
pnpm --filter @trce/api exec tsx ../../scripts/audit/verify-rpc-0009.ts

# 4. Audit Metrik Ukuran File (Services & Komponen UI)
pnpm --filter @trce/api exec tsx ../../scripts/audit/check-file-sizes.ts
```
