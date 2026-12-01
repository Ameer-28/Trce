import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  FileText,
  MapPin,
  QrCode,
  Recycle,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/site-header';
import { LandingRoleRedirect } from '@/components/layout/landing-role-redirect';
import { LandingCtaButton } from '@/components/layout/landing-cta';
import { LandingFooterLinks } from '@/components/layout/landing-footer-links';
import { ScrollWordReveal } from '@/components/common/scroll-word-reveal';
import { CircularLifecycleHero } from '@/features/landing/components/circular-lifecycle-hero';
import { LandingCatalogSection } from '@/features/listings/components/landing-catalog-section';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col trce-page-bg text-[#061716] relative overflow-x-clip font-sans selection:bg-[#0F766E] selection:text-white">
      <LandingRoleRedirect />
      {/* Top Navbar sejajar lebar konten (SiteHeader untuk pengunjung tamu) */}
      <SiteHeader variant="light" />

      {/* Hero Section (Split Editorial Copy + Motion Diagram Siklus Pakaian Sirkular) */}
      <section className="relative py-8 sm:py-10 lg:py-10 xl:py-12 2xl:py-16 overflow-hidden border-b border-[#0F766E]/18">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto] gap-6 lg:gap-x-8 xl:gap-x-10 2xl:gap-x-12 lg:gap-y-5 items-center">
            {/* Editorial Headline & Value Prop */}
            <div className="order-1 lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:self-end text-center lg:text-left flex flex-col items-center lg:items-start space-y-4 sm:space-y-5">
              {/* Main Headline dengan GSAP ScrollTrigger word reveal */}
              <ScrollWordReveal
                as="h1"
                className="text-3xl sm:text-5xl lg:text-[42px] xl:text-[45px] 2xl:text-[52px] font-black tracking-tight text-[#061716] uppercase leading-[1.08]"
                text="Kartu Pakaian Digital Sirkularitas Tekstil."
                highlightPhrase="Sirkularitas Tekstil."
                highlightClassName="text-[#061716] underline decoration-[#0F766E] decoration-4 underline-offset-4"
              />

              <p className="text-sm sm:text-base text-[#3D5451] leading-relaxed font-normal max-w-md">
                Catat serat pakaian, tukar atau donasikan, dan salurkan ke titik kumpul tanpa
                membuka identitas pribadi.
              </p>
            </div>

            {/* Motion Diagram Alur Hidup Pakaian */}
            <div className="order-2 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 lg:self-center w-full">
              <CircularLifecycleHero />
            </div>

            {/* Action Buttons (di bawah ilustrasi pada mobile, di bawah deskripsi pada desktop) */}
            <div className="order-3 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:self-start justify-self-center lg:justify-self-start pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 w-full sm:w-auto">
              <LandingCtaButton />
              <Link
                href="/explore"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] px-5 py-3.5 text-xs font-bold tracking-wider uppercase text-white shadow-md shadow-[#0F766E]/20 transition-colors"
              >
                <span>Jelajah Sirkularitas</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Tinta Malam Frosted Glass Category Spotlights */}
      <section className="w-full trce-hero-bg text-white py-14 sm:py-16 border-y border-[#0F766E]/30">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Category 1: Selulosa Murni */}
            <div className="flex flex-col justify-between p-7 rounded-3xl bg-white/10 border border-white/18 hover:bg-white/14 hover:border-[#FF7A4D]/60 transition-colors shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_16px_36px_-10px_rgba(3,13,12,0.42)] group">
              <div>
                <div className="flex items-center justify-between text-[#FF7A4D] text-xs font-mono">
                  <span>01.</span>
                  <span className="uppercase text-[10px] tracking-widest bg-white/10 px-2.5 py-1 rounded-full border border-white/15 text-[#E3F3F0]">
                    Serat Alam
                  </span>
                </div>
                <h3 className="text-xl font-black text-white mt-4 uppercase tracking-wider">
                  Selulosa Murni
                </h3>
                <p className="text-xs font-semibold text-[#FF7A4D] mt-1">
                  Katun Combed, Linen &amp; Rayon
                </p>
                <p className="mt-3 text-xs text-white/85 leading-relaxed font-normal">
                  Serat tanaman murni dengan daya serap tinggi. Dialirkan ke daur ulang mekanis
                  presisi untuk pemintalan benang baru tanpa penurunan mutu benang.
                </p>
              </div>
              <div className="mt-8 pt-4 border-t border-white/15">
                <Link
                  href="/explore?fiber=cellulose_pure"
                  className="text-xs font-bold tracking-widest uppercase text-[#FF7A4D] group-hover:translate-x-1 transition-transform inline-flex items-center gap-1.5"
                >
                  <span>Lihat Rute Selulosa</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Category 2: Sintetis Murni */}
            <div className="flex flex-col justify-between p-7 rounded-3xl bg-white/10 border border-white/18 hover:bg-white/14 hover:border-[#FF7A4D]/60 transition-colors shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_16px_36px_-10px_rgba(3,13,12,0.42)] group">
              <div>
                <div className="flex items-center justify-between text-[#FF7A4D] text-xs font-mono">
                  <span>02.</span>
                  <span className="uppercase text-[10px] tracking-widest bg-white/10 px-2.5 py-1 rounded-full border border-white/15 text-[#E3F3F0]">
                    Polimer Teknis
                  </span>
                </div>
                <h3 className="text-xl font-black text-white mt-4 uppercase tracking-wider">
                  Sintetis Murni
                </h3>
                <p className="text-xs font-semibold text-[#FF7A4D] mt-1">
                  Poliester, Nilon &amp; Spandeks
                </p>
                <p className="mt-3 text-xs text-white/85 leading-relaxed font-normal">
                  Serat sintetis murni berkekuatan tarik tinggi. Dipisahkan khusus untuk daur ulang
                  termal &amp; peletisasi tanpa kontaminasi serat organik.
                </p>
              </div>
              <div className="mt-8 pt-4 border-t border-white/15">
                <Link
                  href="/explore?fiber=synthetic_pure"
                  className="text-xs font-bold tracking-widest uppercase text-[#FF7A4D] group-hover:translate-x-1 transition-transform inline-flex items-center gap-1.5"
                >
                  <span>Lihat Rute Sintetis</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Category 3: Serat Campuran */}
            <div className="flex flex-col justify-between p-7 rounded-3xl bg-white/10 border border-white/18 hover:bg-white/14 hover:border-[#FF7A4D]/60 transition-colors shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22),0_16px_36px_-10px_rgba(3,13,12,0.42)] group">
              <div>
                <div className="flex items-center justify-between text-[#FF7A4D] text-xs font-mono">
                  <span>03.</span>
                  <span className="uppercase text-[10px] tracking-widest bg-white/10 px-2.5 py-1 rounded-full border border-white/15 text-[#E3F3F0]">
                    Blend Kompleks
                  </span>
                </div>
                <h3 className="text-xl font-black text-white mt-4 uppercase tracking-wider">
                  Serat Campuran
                </h3>
                <p className="text-xs font-semibold text-[#FF7A4D] mt-1">
                  Poly-Cotton &amp; Campuran Serat
                </p>
                <p className="mt-3 text-xs text-white/85 leading-relaxed font-normal">
                  Komposisi multi-serat. Jika layak pakai diprioritaskan untuk bursa tukar/donasi;
                  jika rusak diarahkan ke downcycling atau isolasi termal.
                </p>
              </div>
              <div className="mt-8 pt-4 border-t border-white/15">
                <Link
                  href="/explore?fiber=blend"
                  className="text-xs font-bold tracking-widest uppercase text-[#FF7A4D] group-hover:translate-x-1 transition-transform inline-flex items-center gap-1.5"
                >
                  <span>Lihat Rute Campuran</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Editorial Split Section */}
      <section className="w-full py-16 sm:py-24 border-b border-[#0F766E]/18">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Editorial Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-block px-3.5 py-1 rounded-full trce-glass-tan text-[11px] font-bold tracking-widest uppercase text-[#0F766E]">
                STANDAR BARU SIRKULARITAS
              </div>

              <ScrollWordReveal
                as="h2"
                className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#061716] uppercase leading-[1.08]"
                text="Transparansi Digital Tanpa Kompromi Privasi."
                highlightPhrase="Transparansi Digital"
                highlightClassName="text-[#061716] underline decoration-[#0F766E] decoration-4 underline-offset-4"
              />

              <p className="text-sm sm:text-base text-[#3D5451] leading-relaxed font-normal">
                Setiap helai pakaian yang beredar memiliki paspor digital permanen. Tidak ada lagi
                tebak-tebakan pemilahan kain di bank sampah atau gudang sortir. Algoritma server
                mengklasifikasikan serat secara deterministik berdasarkan care label fisik dan
                mencatat seluruh perpindahan tangan dalam rantai kustodi <em>append-only</em>.
              </p>

              <p className="text-xs sm:text-sm text-[#3D5451] leading-relaxed">
                Trce melindungi data pribadi secara ketat: nama pemilik, nomor telepon, dan lokasi
                sensitif tidak pernah ditampilkan pada halaman publik kode pakaian (zero PII
                leakage).
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <Link
                  href="/g/TR-2K9M4P7V"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#061716] text-white px-7 py-3.5 text-xs font-bold tracking-widest uppercase hover:bg-[#0a2321] shadow-md shadow-[#061716]/20 transition-colors"
                >
                  <FileText className="h-4 w-4 text-[#FF7A4D]" />
                  <span>Buka Kartu Publik (TR-2K9M4P7V)</span>
                </Link>
                <Link
                  href="/drop-points"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] px-6 py-3.5 text-xs font-bold tracking-widest uppercase text-white shadow-md shadow-[#0F766E]/20 transition-colors"
                >
                  <MapPin className="h-4 w-4" />
                  <span>Peta 12 Titik Kumpul</span>
                </Link>
              </div>
            </div>

            {/* Right Clothing Passport Frosted Dark Glass Showcase */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl trce-glass-dark text-white p-7 sm:p-8">
                <div className="flex items-center justify-between pb-4 border-b border-white/15">
                  <div className="flex items-center gap-3">
                    <div className="relative w-11 h-11 rounded-2xl overflow-hidden bg-white/10 border border-white/20 shrink-0">
                      <Image
                        src="/garments/kaus-katun-hitam.jpg"
                        alt="Foto asli Kaus Katun Combed 30s Hitam Solid"
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-mono font-bold text-white tracking-wider">
                        TR-2K9M4P7V
                      </div>
                      <div className="text-[10px] text-[#FF7A4D] uppercase tracking-widest">
                        Paspor Digital Aktif
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full bg-[#0F766E]/35 text-[#E3F3F0] border border-[#0F766E]">
                    Selulosa Murni
                  </span>
                </div>

                <div className="my-5 p-4 rounded-2xl bg-white/6 border border-white/10 space-y-3.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/75">Nama Pakaian:</span>
                    <span className="font-bold text-white">Kaus Katun Combed 30s</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/75">Komposisi Serat:</span>
                    <span className="font-bold text-white">100% Katun</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/75">Rute Akhir Masa Pakai:</span>
                    <span className="font-bold text-white">Daur Ulang Mekanis Benang</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/75">Jaminan Privasi:</span>
                    <span className="font-bold text-[#E3F3F0]">Zero PII Leakage (Anonim)</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs">
                  <span className="text-white/80">Token Serah-Terima:</span>
                  <span className="font-mono font-bold text-[#061716] bg-[#FF7A4D] px-3 py-1 rounded-xl">
                    742918
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: 4-Pillar Frosted Glass Value Cards */}
      <section className="w-full py-12 border-b border-[#0F766E]/18">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            <div className="trce-glass rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-[#FAF6EF] flex items-center justify-center shrink-0">
                <QrCode className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-black tracking-wider uppercase text-[#061716]">
                  Paspor Digital
                </div>
                <div className="text-[11px] text-[#3D5451] mt-0.5">
                  QR unik &amp; identitas serat teruji
                </div>
              </div>
            </div>
            <div className="trce-glass rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-[#FAF6EF] flex items-center justify-center shrink-0">
                <Recycle className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-black tracking-wider uppercase text-[#061716]">
                  Daur Ulang Presisi
                </div>
                <div className="text-[11px] text-[#3D5451] mt-0.5">
                  Klasifikasi deterministik di server
                </div>
              </div>
            </div>
            <div className="trce-glass rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-[#FAF6EF] flex items-center justify-center shrink-0">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-black tracking-wider uppercase text-[#061716]">
                  12 Titik Kumpul
                </div>
                <div className="text-[11px] text-[#3D5451] mt-0.5">
                  Bank sampah terverifikasi se-DKI
                </div>
              </div>
            </div>
            <div className="trce-glass rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-[#FAF6EF] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-black tracking-wider uppercase text-[#061716]">
                  Rantai Terbuka
                </div>
                <div className="text-[11px] text-[#3D5451] mt-0.5">
                  Kustodi append-only bebas bocor PII
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Catalog Showcase */}
      <section className="w-full py-16 sm:py-24 border-b border-[#0F766E]/18">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between pb-8 border-b border-[#0F766E]/18 mb-8">
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-[#061716]">
              Katalog Sirkular Trce
            </h2>
            <Link
              href="/explore"
              className="text-xs font-bold tracking-widest uppercase text-[#0F766E] underline underline-offset-4 hover:text-[#0B5B55] transition-colors"
            >
              Lihat Semua Bursa →
            </Link>
          </div>

          <LandingCatalogSection />
        </div>
      </section>

      {/* Section 6: Panduan Uji Coba & Akun Demo */}
      <section
        id="panduan-demo"
        className="w-full bg-[#E3F3F0]/80 py-16 sm:py-24 border-b border-[#0F766E]/20"
      >
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#061716] text-[#FF7A4D] text-[10px] font-bold uppercase tracking-widest mb-3">
                <Sparkles className="h-3 w-3" />
                <span>Panduan Akun Demo &amp; Uji Alur</span>
              </div>
              <ScrollWordReveal
                as="h2"
                className="text-2xl sm:text-3xl font-black text-[#061716] tracking-tight uppercase"
                text="Akun Demo & Skenario Pengujian Siap Pakai"
                highlightPhrase="Siap Pakai"
                highlightClassName="text-[#061716] underline decoration-[#0F766E] decoration-4 underline-offset-4"
              />
              <p className="mt-2 text-xs sm:text-sm text-[#3D5451] max-w-2xl">
                Database telah di-seed dengan <strong>36 pakaian lengkap</strong> (seluruh kelas
                serat &amp; kondisi),
                <strong> 12 titik kumpul</strong> se-Indonesia, dan 3 peran pengguna aktif. Silakan
                masuk untuk menguji seluruh alur kerja.
              </p>
            </div>
            <div className="text-xs text-[#3D5451] trce-glass p-4 rounded-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#061716]">Konsumen &amp; Petugas:</span>
                <code className="px-2.5 py-1 bg-[#061716] text-[#FF7A4D] rounded-xl font-mono font-bold text-xs select-all">
                  DemoUser123!
                </code>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#061716]">Admin Platform:</span>
                <code className="px-2.5 py-1 bg-[#061716] text-[#FF7A4D] rounded-xl font-mono font-bold text-xs select-all">
                  TrceAdmin#2026!84
                </code>
              </div>
              <p className="text-[11px] text-[#3D5451]">
                Gunakan kredensial konsumen, petugas titik kumpul, atau admin di bawah ini untuk
                mencoba seluruh alur aplikasi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 xl:gap-8">
            {/* Akun 1: Consumer Rina */}
            <div className="trce-glass rounded-3xl p-7 flex flex-col justify-between hover:border-[#0F766E]/45 transition-colors">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#061716] text-white text-xs font-bold uppercase tracking-wider">
                    <Users className="h-3.5 w-3.5 text-[#FF7A4D]" />
                    Peran Konsumen
                  </span>
                  <span className="text-xs text-[#3D5451] font-mono">P1 · Consumer</span>
                </div>
                <h3 className="text-lg font-bold text-[#061716]">Rina Maharani</h3>
                <p className="text-xs text-[#3D5451] mt-0.5">
                  Mahasiswi &amp; Thrifter (Jakarta Selatan)
                </p>

                <div className="mt-5 p-4 rounded-2xl trce-glass-subtle text-xs space-y-1.5">
                  <div>
                    <span className="text-[#3D5451]">Email:</span>{' '}
                    <code className="font-mono font-bold text-[#061716] select-all">
                      consumer@trce.demo
                    </code>
                  </div>
                  <div>
                    <span className="text-[#3D5451]">Kata Sandi:</span>{' '}
                    <code className="font-mono font-bold text-[#061716] select-all">
                      DemoUser123!
                    </code>
                  </div>
                </div>

                <div className="mt-5 space-y-2 text-xs text-[#3D5451]">
                  <div className="font-bold text-[#061716] uppercase tracking-wider text-[11px]">
                    Skenario Uji Coba:
                  </div>
                  <ul className="list-disc pl-4 space-y-1.5 text-[#3D5451]">
                    <li>
                      Buka <strong>Lemari Pakaian</strong> (/wardrobe) dengan 25+ koleksi baju.
                    </li>
                    <li>Lihat detail pakaian, unduh hangtag QR atau buka halaman cetak.</li>
                    <li>
                      Coba menu <strong>Tukar/Donasi</strong> dan kelola tawaran barter dari Budi.
                    </li>
                    <li>
                      Pilih pakaian rusak lalu klik <strong>Akhiri Masa Pakai</strong> untuk rute
                      daur ulang.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-[#0F766E]/18">
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] py-3.5 text-xs font-bold uppercase tracking-widest text-white transition-colors"
                >
                  <span>Masuk sebagai Konsumen</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E3F3F0]" />
                </Link>
              </div>
            </div>

            {/* Akun 2: Collector Pak Dedi */}
            <div className="trce-glass rounded-3xl p-7 flex flex-col justify-between hover:border-[#0F766E]/45 transition-colors">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#061716] text-white text-xs font-bold uppercase tracking-wider">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FF7A4D]" />
                    Petugas Titik Kumpul
                  </span>
                  <span className="text-xs text-[#3D5451] font-mono">P2 · Collector</span>
                </div>
                <h3 className="text-lg font-bold text-[#061716]">Pak Dedi Sutisna</h3>
                <p className="text-xs text-[#3D5451] mt-0.5">Pengelola Bank Sampah Berkah Hijau</p>

                <div className="mt-5 p-4 rounded-2xl trce-glass-subtle text-xs space-y-1.5">
                  <div>
                    <span className="text-[#3D5451]">Email:</span>{' '}
                    <code className="font-mono font-bold text-[#061716] select-all">
                      collector@trce.demo
                    </code>
                  </div>
                  <div>
                    <span className="text-[#3D5451]">Kata Sandi:</span>{' '}
                    <code className="font-mono font-bold text-[#061716] select-all">
                      DemoUser123!
                    </code>
                  </div>
                </div>

                <div className="mt-4 p-3.5 rounded-2xl trce-glass-tan text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1 text-[#061716]">
                    <Sparkles className="h-3.5 w-3.5 text-[#0F766E]" /> Token Uji Coba Langsung:
                  </div>
                  <div className="text-[#3D5451]">
                    Kode Pakaian:{' '}
                    <code className="font-mono font-bold text-[#061716] select-all bg-white/80 px-2 py-0.5 rounded-lg">
                      TR-X4DA9R1D
                    </code>
                  </div>
                  <div className="text-[#3D5451]">
                    Token 6-Digit:{' '}
                    <code className="font-mono font-bold text-[#061716] select-all bg-white/80 px-2 py-0.5 rounded-lg">
                      742918
                    </code>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#3D5451]">
                  <div className="font-bold text-[#061716] uppercase tracking-wider text-[11px]">
                    Skenario Uji Coba:
                  </div>
                  <ul className="list-disc pl-4 space-y-1.5 text-[#3D5451]">
                    <li>
                      Buka menu <strong>Dasbor Titik Kumpul</strong> (/collector).
                    </li>
                    <li>
                      Gunakan kode dan token di atas untuk menguji <strong>Wizard 3 Layar</strong>.
                    </li>
                    <li>
                      Lakukan verifikasi komposisi label fisik untuk data belum terverifikasi.
                    </li>
                    <li>
                      Buka tab <strong>Daftar Batch</strong> dan cetak{' '}
                      <strong>Lembar Manifest Recycler</strong>.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-[#0F766E]/18">
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] py-3.5 text-xs font-bold uppercase tracking-widest text-white transition-colors"
                >
                  <span>Masuk sebagai Petugas</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E3F3F0]" />
                </Link>
              </div>
            </div>

            {/* Akun 3: Admin Platform */}
            <div className="trce-glass rounded-3xl p-7 flex flex-col justify-between hover:border-[#0F766E]/45 transition-colors">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#061716] text-white text-xs font-bold uppercase tracking-wider">
                    <Settings className="h-3.5 w-3.5 text-[#FF7A4D]" />
                    Admin Platform
                  </span>
                  <span className="text-xs text-[#3D5451] font-mono">P3 · Admin</span>
                </div>
                <h3 className="text-lg font-bold text-[#061716]">Siti Admin Trce</h3>
                <p className="text-xs text-[#3D5451] mt-0.5">
                  Administrator Ekosistem &amp; Tata Kelola Trce
                </p>

                <div className="mt-5 p-4 rounded-2xl trce-glass-subtle text-xs space-y-1.5">
                  <div>
                    <span className="text-[#3D5451]">Email:</span>{' '}
                    <code className="font-mono font-bold text-[#061716] select-all">
                      admin@trce.demo
                    </code>
                  </div>
                  <div>
                    <span className="text-[#3D5451]">Kata Sandi:</span>{' '}
                    <code className="font-mono font-bold text-[#061716] select-all">
                      TrceAdmin#2026!84
                    </code>
                  </div>
                </div>

                <div className="mt-5 space-y-2 text-xs text-[#3D5451]">
                  <div className="font-bold text-[#061716] uppercase tracking-wider text-[11px]">
                    Skenario Uji Coba:
                  </div>
                  <ul className="list-disc pl-4 space-y-1.5 text-[#3D5451]">
                    <li>
                      Buka <strong>Panel Admin</strong> (/admin) untuk memantau operasional dan
                      kelola peran pengguna (/admin/users).
                    </li>
                    <li>
                      Kelola serta verifikasi direktori <strong>Titik Kumpul</strong>{' '}
                      (/admin/drop-points).
                    </li>
                    <li>
                      Tambah dan kelola <strong>Mitra Merek</strong> sirkular baru di menu{' '}
                      <strong>/admin/brands</strong>.
                    </li>
                    <li>
                      Audit aliran batch tekstil melalui <strong>Manifest Recycler</strong>{' '}
                      (/admin/recycler).
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-[#0F766E]/18">
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] py-3.5 text-xs font-bold uppercase tracking-widest text-white transition-colors"
                >
                  <span>Masuk sebagai Admin</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#E3F3F0]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer (Tinta Malam Dark Glass Editorial Footer) */}
      <footer className="w-full trce-hero-bg text-[#FAF6EF]/85 py-14 border-t border-[#0F766E]/30">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-white/15">
            <div className="flex items-center gap-3">
              <div className="h-8 flex items-center justify-center shrink-0">
                <Image
                  src="/trce-logo-v2.png"
                  alt="Logo Trce"
                  width={38}
                  height={32}
                  className="h-8 w-auto object-contain invert"
                  unoptimized
                />
              </div>
              <span className="text-xl font-black tracking-widest uppercase text-white">TRCE</span>
              <span className="text-xs text-[#FF7A4D]">
                — Kartu Pakaian Digital &amp; Daur Ulang Tekstil
              </span>
            </div>

            <LandingFooterLinks />
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/70">
            <div>© 2026 Trce · Platform Sirkularitas Tekstil</div>
            <div>Trce Platform Sirkularitas Tekstil &amp; Paspor Digital Pakaian Indonesia</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
