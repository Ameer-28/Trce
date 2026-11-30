# Trce — Kartu Pakaian Digital & Rekomendasi Rute Akhir Masa Pakai

> **Platform Paspor Pakaian Digital & Rekomendasi Rute Sirkular Tekstil**  
> _Mendukung Konsumsi dan Produksi Tekstil yang Bertanggung Jawab (SDG 12)_

---

## 📌 Ringkasan Eksekutif

**Trce** adalah web app sirkularitas tekstil yang memberikan **"Kartu Pakaian" digital** (terinspirasi konsep _Digital Product Passport_) untuk setiap helai pakaian. Trce menjaga integritas data komposisi bahan dari label fisik, memfasilitasi pertukaran/donasi antar-konsumen untuk pakaian layak pakai, serta memberikan rekomendasi deterministik ke mana pakaian rusak harus dibawa (daur ulang serat selulosa murni, serat sintetis murni, downcycle campuran, atau perbaikan) beserta agregasi batching di titik kumpul.

### Permasalahan yang Diselesaikan

1. **Label Pudar & Informasi Hilang:** Konsumen memotong label gatal atau label pudar setelah pencucian berulang, sehingga komposisi serat tidak diketahui saat pakaian hendak didaur ulang.
2. **Kontaminasi Campuran Serat:** Pelaku daur ulang membutuhkan pasokan serat murni (≥ 95% selulosa murni seperti katun/linen/viskosa, atau sintetis murni seperti polyester/nylon). Pakaian campuran atau berkandungan _elastane_ yang tercampur merusak proses kimia dan mekanis daur ulang.
3. **Pencatatan Manual di Titik Kumpul:** Bank sampah dan titik kumpul tekstil kesulitan memilah secara cepat tanpa instrumen laboratorium, serta mencatat muatan bale secara manual di atas kertas.

---

## 🎯 Tiga Pilar Utama Trce

```
[ Lemari Konsumen ] ──(Buat Kartu Pakaian)──> [ QR Hangtag Publik ]
         │
         ├── Layak Pakai ──> [ Marketplace Tukar / Donasi ] ──> [ Rantai Kustodi Bertambah ]
         │
         └── Rusak/Afkir ──> [ Rekomendasi Rute Presisi ]
                                      │
                                      ▼ (Token 6-Digit Sekali Pakai)
                           [ Titik Kumpul / Bank Sampah ]
                                      │
                                      ▼ (Wizard 3 Layar & Verifikasi Label)
                           [ Agregasi Batch Terpilah ]
                                      │
                                      ▼
                           [ Lembar Manifest Cetak Recycler ]
```

1. **Kartu Pakaian Digital & QR Publik:**
   - Pencatatan komposisi serat ≤ 3 langkah dengan indikator total 100% live.
   - Generator kode publik **Crockford Base32** (`TR-XXXXXXXX`) yang aman dari salah baca manusia (tanpa huruf I, L, O, U).
   - Cetak hangtag QR (`qrcode.react`) untuk disematkan di kerah pakaian.
   - Halaman publik `/g/[code]` yang aman dari kebocoran data pribadi (**Zero PII Leakage**).

2. **Marketplace Sirkular Komunitas (Tukar & Donasi):**
   - Menghubungkan pakaian layak pakai tanpa perantara uang.
   - Transaksi serah-terima atomik via PostgreSQL RPC (`fn_complete_transfer`) yang tahan balapan konkurensi.
   - Pencatatan riwayat kepemilikan append-only pada tabel `custody_events`.

3. **Rute Akhir Masa Pakai, Penyerahan Aman & Batching Otomatis:**
   - Mesin aturan deterministik (`classifyFiber` & `recommendRoute`) berbasis standar kemurnian serat 95/5 dan isolasi sensitif serat elastane.
   - Pencarian titik kumpul terdekat dengan formula jarak **Haversine** dan peta interaktif **Leaflet** (OpenStreetMap).
   - Serah-terima aman menggunakan **Token 6-Digit Sekali Pakai** dengan SHA-256 + Pepper dan batas toleransi 5 kali percobaan.
   - Wizard serah-terima 3 layar untuk petugas titik kumpul dengan penegakan verifikasi label fisik untuk data belum terverifikasi.
   - Pengelompokan pakaian ke dalam batch bale terpilah (`batches` & `batch_items`) dan pencetakan **Lembar Manifest Recycler** bergaransi integritas sirkular.

---

## 🚀 Panduan Akun Demo & Uji Alur

Sistem telah dilengkapi dengan data demo siap pakai mencakup **34 pakaian**, **12 titik kumpul se-Indonesia**, dan **3 akun peran terpisah**.

### Kredensial Akun Demo

| Peran        | Nama Akun        | Email                 | Kata Sandi     | Deskripsi                                                                            |
| ------------ | ---------------- | --------------------- | -------------- | ------------------------------------------------------------------------------------ |
| **Konsumen** | Rina Maharani    | `consumer@trce.demo`  | `DemoUser123!` | Mahasiswi thrifter, mengelola lemari pakaian, barter, dan serah-terima.              |
| **Petugas**  | Pak Dedi Sutisna | `collector@trce.demo` | `DemoUser123!` | Pengelola Bank Sampah Berkah Hijau Jakarta Pusat, memproses serah-terima & manifest. |

---

### Skenario Pengujian Interaktif

#### Skenario A: Konsumen (Rina Maharani)

1. Buka halaman masuk (`/login`) dan gunakan kredensial `consumer@trce.demo`.
2. Klik menu **Lemari Pakaian** (`/wardrobe`):
   - Lihat daftar pakaian dengan badge warna kelas serat dan status.
   - Klik salah satu pakaian (misal _Kaus Katun Combed 30s_) untuk melihat detail komposisi, riwayat rantai kustodi, dan unduh QR Hangtag atau buka halaman cetak.
3. Klik tombol **+ Tambah Pakaian** (`/wardrobe/new`):
   - Coba formulir multi-langkah: pilih kategori, kondisi, sumber data, dan isi persentase serat hingga indikator bar mencapai 100%.
4. Klik tab **Tukar / Donasi** atau kunjungi `/wardrobe/requests`:
   - Lihat permintaan barter masuk dari Budi Santoso untuk kemeja safari katun linen.
   - Lakukan konfirmasi penerimaan untuk menguji perpindahan kepemilikan atomik.
5. Pada pakaian berstatus rusak, klik **Akhiri Masa Pakai**:
   - Sistem menampilkan rute rekomendasi, alasan pemilihan rute, dan tingkat keyakinan (_confidence_).
   - Pilih titik kumpul pada peta Leaflet atau daftar alternatif untuk menghasilkan **Token 6-Digit Sekali Pakai**.

#### Skenario B: Petugas Titik Kumpul (Pak Dedi Sutisna)

1. Masuk sebagai `collector@trce.demo`.
2. Buka menu **Dasbor Titik Kumpul** (`/collector`):
   - Sistem mendeteksi titik kumpul kelolaan: _[Sampel] Bank Sampah Induk Berkah Hijau_.
3. Masukkan data uji serah-terima yang telah disiapkan:
   - **Kode Publik:** `TR-X4DA9R1D`
   - **Token 6-Digit:** `742918`
4. Jalankan **Wizard 3 Layar**:
   - **Layar 1:** Autentikasi token dan pembacaan data Kartu Pakaian.
   - **Layar 2 (Verifikasi Fisik):** Karena data awal bersumber perkiraan (_estimated_), sistem mewajibkan verifikasi komposisi fisik label pakaian. Lihat pratinjau rute yang langsung diperbarui secara instan.
   - **Layar 3 (Alokasi Batch):** Konfirmasi drop-off. Pakaian otomatis dimasukkan ke batch bale yang sesuai via RPC Postgres `fn_drop_off`.
5. Buka tab **Daftar Batch Titik Kumpul**:
   - Lihat batch serat selulosa murni, serat sintetis murni, dan downcycle campuran.
   - Klik salah satu batch untuk membuka **Lembar Manifest Recycler** (`/collector/batches/[id]`) dan uji tombol **Cetak Manifest** (`@media print` siap cetak ke printer/PDF).

#### Skenario C: Paspor Publik & Uji Privasi (Tanpa Login)

1. Buka halaman publik: `http://localhost:3000/g/TR-2K9M4P7V` di jendela incognito.
2. Perhatikan bahwa informasi serat, status pakaian, dan timeline rantai kustodi dapat diaudit secara transparan, namun **nama pemilik, email, dan alamat tidak ditampilkan sama sekali** (memenuhi prinsip perlindungan data pribadi).

---

## 🛠️ Arsitektur Teknis & Tech Stack

Aplikasi dibangun dengan arsitektur monorepo modern menggunakan **pnpm workspaces**:

```
trce/
├── apps/
│   ├── web/                 # Next.js 16 (App Router, Turbopack, Tailwind CSS v4)
│   └── api/                 # Hono 4 on Node.js 24 LTS (Layered Architecture)
├── packages/
│   └── shared/              # Mesin domain murni, Zod 4 schemas, DB types
├── scripts/
│   └── seed-demo.ts         # Skrip pembangkit data demo komprehensif
└── supabase/
    ├── migrations/          # Migrasi skema SQL (enums, tables, RLS deny-all, RPC)
    ├── seed.sql             # 12 titik kumpul sampel se-Indonesia
    └── seed-demo.sql        # 34 pakaian demo, 4 batch, 4 akun pengguna
```

### Rincian Teknologi

| Komponen            | Teknologi                     | Keterangan                                                                                                                                                                       |
| ------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Runtime**         | Node.js 24 LTS                | ESM murni (`"type": "module"`), performa tinggi.                                                                                                                                 |
| **Package Manager** | pnpm 10.x                     | Workspace monorepo terisolasi (`--frozen-lockfile`).                                                                                                                             |
| **Frontend**        | Next.js 16.4 (App Router)     | Turbopack default, React 19 Server Components, `proxy.ts`.                                                                                                                       |
| **Styling & UI**    | Tailwind CSS v4 + shadcn/ui   | Konfigurasi CSS-first (`@theme`), font Poppins, Lucide React icons.                                                                                                              |
| **Peta Interaktif** | Leaflet 1.9 + React-Leaflet 5 | Client-side dynamic import (`ssr: false`), atribut OpenStreetMap wajib, daftar alternatif keyboard-accessible.                                                                   |
| **Backend API**     | Hono 4 on Node.js             | Arsitektur berlapis: Route (tipis) → Service (logika bisnis) → Repository (DB).                                                                                                  |
| **Validasi Skema**  | Zod 4                         | Validasi bersama di `packages/shared`, penanganan envelope error terpadu.                                                                                                        |
| **Keamanan Auth**   | Supabase Auth (GoTrue) + jose | Verifikasi JWT via Remote JWKS (`auth/v1/.well-known/jwks.json`), cookie auth via `@supabase/ssr`.                                                                               |
| **Database**        | PostgreSQL on Supabase        | Row Level Security (RLS) Deny-All aktif di seluruh tabel publik, RPC stored procedures (`fn_create_garment`, `fn_complete_transfer`, `fn_drop_off`), rantai kustodi append-only. |
| **Testing**         | Vitest + Playwright           | Unit/API test (Vitest) dengan cakupan cabang 100% pada domain rules + E2E Playwright desktop & mobile.                                                                           |

---

## 💻 Panduan Instalasi & Menjalankan Lokal

### Prasyarat

- **Node.js:** Versi 24 LTS (`node -v` ≥ 24.0.0)
- **pnpm:** Versi 10.x (`pnpm -v` ≥ 10.0.0)
- **Git**

### Langkah Instalasi

1. **Clone repository:**

   ```bash
   git clone https://github.com/username/trce.git
   cd trce
   ```

2. **Pasang seluruh dependensi:**

   ```bash
   pnpm install
   ```

3. **Konfigurasi Environment:**
   Salin `.env.example` ke direktori aplikasi masing-masing:
   - `apps/web/.env.local`:
     ```env
     NEXT_PUBLIC_SUPABASE_URL="https://<your-project-ref>.supabase.co"
     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="<your-publishable-key>"
     NEXT_PUBLIC_API_URL="http://localhost:3001"
     NEXT_PUBLIC_SITE_URL="http://localhost:3000"
     ```
   - `apps/api/.env`:
     ```env
     PORT="3001"
     NODE_ENV="development"
     LOG_LEVEL="info"
     ALLOWED_ORIGINS="http://localhost:3000,http://127.0.0.1:3000"
     SUPABASE_URL="https://<your-project-ref>.supabase.co"
     SUPABASE_SECRET_KEY="<supabase-secret-key>"
     HANDOVER_TOKEN_PEPPER="sample_handover_pepper_secret_min_32_chars"
     ```

4. **Jalankan Skrip Seed Data Demo (Opsional bila reset DB):**

   ```bash
   pnpm seed:demo
   ```

   > **Prosedur Seeding Database Produksi (Khusus Operator Manusia / HUMAN):**
   > Untuk mencegah mutasi atau kebocoran data secara tidak sengaja, eksekusi seeding langsung dilindungi oleh guard `assertSafeSeedTarget()` (7g) yang terpisah dari guard tes.
   > Langkah oleh operator manusia:
   >
   > 1. Setel variabel lingkungan target:
   >    ```bash
   >    export SEED_ALLOWED_REF="<target-project-ref>"
   >    export RUN_DB_SEED="1"
   >    ```
   > 2. Jalankan skrip dengan argumen konfirmasi eksplisit:
   >    ```bash
   >    pnpm --filter @trce/api exec tsx ../../scripts/seed-demo.ts --confirm-target="<target-project-ref>"
   >    ```
   > 3. Skrip memvalidasi kecocokan identik antara `SEED_ALLOWED_REF`, `SUPABASE_URL`, dan `--confirm-target`. Jika ada perbedaan, eksekusi dibatalkan seketika.

5. **Jalankan Server Pengembangan (Concurrent):**
   Buka dua terminal atau jalankan masing-masing:

   ```bash
   # Terminal 1: Backend API Hono (Port 3001)
   pnpm --filter @trce/api dev

   # Terminal 2: Frontend Web Next.js 16 (Port 3000)
   pnpm --filter @trce/web dev
   ```

6. **Buka Aplikasi di Browser:**
   Akses [http://localhost:3000](http://localhost:3000).

---

## 🧪 Pengujian & Jaminan Mutu Kode

Seluruh kode mematuhi standar _Definition of Done_ yang ketat:

```bash
# 1. Jalankan Unit & API Test (Vitest; suite .integration.test.ts aktif bila RUN_DB_TESTS=1)
pnpm test

# 2. Periksa Type Safety TypeScript (Strict mode di seluruh workspace)
pnpm typecheck

# 3. Jalankan Linter ESLint (0 errors, 0 warnings)
pnpm lint

# 4. Bangun Artefak Produksi (Turbopack + tsup)
pnpm build

# 5. Jalankan Pengujian End-to-End (Playwright desktop & mobile)
pnpm test:e2e
```

---

## ⚖️ Kepatuhan & Pernyataan Orisinalitas

1. **Arsitektur Terbuka:** Seluruh kode, skema database, dan aturan domain dirancang untuk mendukung transparansi komposisi serat tekstil dan alur daur ulang pakaian.
2. **Kerahasiaan & Kunci:** Repositori ini bersifat publik. Tidak ada kredensial atau _service role key_ rahasia yang di-commit ke dalam repositori git.
3. **Klaim Dampak Bertanggung Jawab:** Sesuai prinsip kejujuran ilmiah, Trce tidak membuat klaim metrik karbon (kg CO₂e) atau ton limbah tanpa metodologi terverifikasi pihak ketiga. Data yang disajikan berfokus murni pada fakta fisik: jenis serat, persentase bahan, kemurnian rute, dan riwayat perpindahan tangan.

---

_Dikembangkan dengan dedikasi untuk masa depan sirkular tekstil Indonesia._
