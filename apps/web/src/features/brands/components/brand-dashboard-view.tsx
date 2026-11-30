'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { resolveRoleScopedHref } from '@/lib/roles';
import { fetchBrands } from '../api';
import { AddBrandModal } from './add-brand-modal';
import { EcoDesignSimulator } from './eco-design-simulator';

export interface BrandDashboardViewProps {
  isAdminMode?: boolean;
}

export function BrandDashboardView({ isAdminMode = false }: BrandDashboardViewProps = {}) {
  const pathname = usePathname();
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const {
    data: brands = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['b2b-brands'],
    queryFn: fetchBrands,
  });

  const totalDpp = brands.reduce((sum, b) => sum + b.dpp_registered_count, 0);
  const avgMono =
    brands.length > 0
      ? Math.round(brands.reduce((sum, b) => sum + b.mono_material_percentage, 0) / brands.length)
      : 0;
  const avgTakeBack =
    brands.length > 0
      ? (brands.reduce((sum, b) => sum + b.take_back_rate, 0) / brands.length).toFixed(1)
      : '0.0';

  const kpiStrip = [
    {
      index: '01.',
      value: `${brands.length} Merek`,
      label: 'Mitra Sirkular Terdaftar',
      accent: 'text-white',
    },
    {
      index: '02.',
      value: `${totalDpp.toLocaleString('id-ID')} Unit`,
      label: 'Paspor Digital Beredar',
      accent: 'text-white',
    },
    {
      index: '03.',
      value: `${avgMono}%`,
      label: 'Rata-rata Mono-Material',
      accent: 'text-[#FF7A4D]',
    },
    {
      index: '04.',
      value: `${avgTakeBack}%`,
      label: 'Tingkat Pengembalian (Take-back)',
      accent: 'text-white',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Editorial Hero Header */}
      <header className="space-y-4 pb-8 border-b border-[#0F766E]/20">
        <div className="inline-block px-3.5 py-1 rounded-full trce-glass-tan text-[11px] font-bold tracking-widest uppercase text-[#061716]">
          Portal Mitra Merek Sirkular
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#061716] uppercase leading-[1.06] max-w-5xl">
          Transparansi Paspor Digital &amp; Indeks Sirkularitas Merek Fesyen
        </h1>

        <p className="text-sm sm:text-base text-[#3D5451] leading-relaxed max-w-3xl">
          Menghubungkan produsen garmen dengan siklus tertutup: lacak tingkat pengembalian pakaian
          (take-back rate), pantau kemurnian serat mono-material untuk kesiapan daur ulang, dan uji
          kelayakan desain sebelum pakaian masuk jalur produksi.
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
          {isAdminMode ? (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-7 py-3.5 text-xs font-bold tracking-widest uppercase text-white hover:bg-[#0B5B55] shadow-md shadow-[#061716]/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Mitra Merek</span>
            </button>
          ) : (
            <Link
              href={resolveRoleScopedHref({ pathname }, 'explore')}
              className="inline-flex items-center justify-center gap-2 rounded-2xl trce-glass px-6 py-3.5 text-xs font-bold tracking-widest uppercase text-[#061716] hover:border-[#0F766E]/45 transition-all"
            >
              <span>Jelajah Pakaian Beredar</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          <a
            href="#simulator"
            className={`inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-xs font-bold tracking-widest uppercase transition-all ${
              isAdminMode
                ? 'trce-glass text-[#061716] hover:border-[#0F766E]/45'
                : 'bg-[#0F766E] text-white hover:bg-[#0B5B55] shadow-md shadow-[#061716]/20'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Eco-Design Simulator</span>
          </a>
        </div>
      </header>

      {/* Dark Space Cadet Glass KPI Strip */}
      <section className="trce-hero-bg text-white border border-[#0F766E]/30 rounded-3xl p-5 sm:p-7 shadow-xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {kpiStrip.map((kpi) => (
            <div
              key={kpi.index}
              className="p-4 sm:p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex flex-col justify-between gap-2"
            >
              <span className="text-xs font-mono text-[#FF7A4D]">{kpi.index}</span>
              <div>
                <div className={`text-2xl sm:text-3xl font-black tracking-tight ${kpi.accent}`}>
                  {kpi.value}
                </div>
                <div className="text-xs text-white/80 mt-1">{kpi.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Directory of Partner Brands */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#0F766E]/20">
          <div>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-[#061716]">
              Merek Mitra Sirkular Terdaftar
            </h2>
            <p className="text-xs sm:text-sm text-[#3D5451] mt-1">
              Merek yang telah mengadopsi identifikasi bahan digital dan berkomitmen terhadap daur
              ulang pakaian
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#3D5451]">
            {brands.length} Mitra Aktif
          </span>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs font-bold uppercase tracking-wider text-[#3D5451] flex items-center justify-center gap-2 trce-glass rounded-3xl">
            <Loader2 className="w-4 h-4 animate-spin text-[#061716]" />
            <span>Memuat data merek mitra...</span>
          </div>
        ) : isError ? (
          <div className="p-6 rounded-3xl bg-red-50/90 border border-red-300 text-xs text-red-900">
            Gagal memuat direktori merek mitra.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {brands.map((brand) => (
              <Card
                key={brand.id}
                className="p-6 rounded-3xl flex flex-col justify-between hover:-translate-y-0.5 hover:border-[#0F766E]/35 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#061716] text-[#FF7A4D] text-[10px] font-bold uppercase tracking-wider">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Mitra Terverifikasi</span>
                    </span>
                    <span className="text-xs text-[#3D5451] font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {brand.founded_city}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-[#061716]">
                      {brand.name}
                    </h3>
                    <p className="text-xs text-[#3D5451] font-semibold mt-0.5">{brand.tagline}</p>
                    <p className="text-xs text-[#3D5451] mt-2 leading-relaxed line-clamp-3">
                      {brand.description}
                    </p>
                  </div>

                  {/* Brand Metrics */}
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#0F766E]/20 text-xs">
                    <div className="p-3 rounded-2xl trce-glass-subtle">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
                        Mono-Material
                      </div>
                      <div className="font-black text-[#061716] text-base mt-0.5">
                        {brand.mono_material_percentage}%
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl trce-glass-subtle">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
                        Take-Back Rate
                      </div>
                      <div className="font-black text-[#061716] text-base mt-0.5">
                        {brand.take_back_rate}%
                      </div>
                    </div>
                  </div>

                  {/* Sample DPP Garments */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
                      Contoh Paspor Digital:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {brand.sample_garment_codes.map((code) => (
                        <Link
                          key={code}
                          href={resolveRoleScopedHref({ pathname }, 'garment', code)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full trce-glass-subtle text-[#061716] font-mono text-xs font-bold hover:bg-[#061716] hover:text-white transition-colors"
                        >
                          <span>{code}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-5 border-t border-[#0F766E]/20">
                  <div className="text-xs text-[#3D5451]">
                    Terdaftar:{' '}
                    <strong className="text-[#061716]">
                      {brand.dpp_registered_count} paspor pakaian
                    </strong>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Simulator Section */}
      <section id="simulator" className="pt-2">
        <EcoDesignSimulator />
      </section>

      {isAdminMode && (
        <AddBrandModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
      )}
    </div>
  );
}
