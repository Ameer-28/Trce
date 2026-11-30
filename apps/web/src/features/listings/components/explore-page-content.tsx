import * as React from 'react';
import { BackLink } from '@/components/common/back-link';
import { ExploreView } from '@/features/listings/components/explore-view';

function ExploreFallback() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 pt-6 animate-pulse">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="rounded-3xl trce-glass overflow-hidden">
          <div className="aspect-square w-full bg-[#0F766E]/20" />
          <div className="p-4 space-y-3">
            <div className="h-3 w-1/2 rounded-lg bg-[#0F766E]/20" />
            <div className="h-4 w-5/6 rounded-lg bg-[#0F766E]/20" />
            <div className="h-11 w-full rounded-xl bg-[#0F766E]/20 mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Konten utama halaman Jelajah Tukar & Donasi yang dipakai bersama di rute publik maupun portal peran.
 */
export function ExplorePageContent() {
  return (
    <div className="space-y-6">
      <header className="space-y-3 pb-1">
        <BackLink className="mb-0" />

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#061716] uppercase leading-[1.06]">
          Tukar &amp; Donasi
        </h1>

        <p className="text-sm sm:text-base text-[#3D5451] max-w-3xl leading-relaxed">
          Perpanjang usia pakai pakaian. Telusuri pakaian layak pakai dengan komposisi serat
          tercatat berdasarkan kategori, ukuran, warna, jenis serat, maupun kota.
        </p>
      </header>

      <React.Suspense fallback={<ExploreFallback />}>
        <ExploreView />
      </React.Suspense>
    </div>
  );
}
