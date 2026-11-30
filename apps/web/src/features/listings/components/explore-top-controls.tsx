'use client';

import * as React from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ExploreActiveChips } from '@/features/listings/components/explore-active-chips';
import type { ExploreFilters } from '@/features/listings/lib/filter-explore-listings';

interface ExploreTopControlsProps {
  filters: ExploreFilters;
  activeFilterCount: number;
  onFiltersChange: (updater: (prev: ExploreFilters) => ExploreFilters) => void;
  onResetAll: () => void;
  onOpenFilterDrawer: () => void;
}

/**
 * Bilah kontrol atas halaman Tukar & Donasi bergaya Adidas:
 * pencarian ringkas khusus mobile (< lg), daftar chip filter aktif sejajar di kiri,
 * dan tombol kanan "Filter & Urutkan" yang memicu laci filter dari sisi kanan.
 */
export function ExploreTopControls({
  filters,
  activeFilterCount,
  onFiltersChange,
  onResetAll,
  onOpenFilterDrawer,
}: ExploreTopControlsProps) {
  const query = filters.q;

  return (
    <section aria-label="Kontrol filter katalog" className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Kotak pencarian in-page hanya ditampilkan di layar kecil (< lg); desktop memakai search navbar */}
        <div className="relative w-full lg:hidden">
          <label htmlFor="explore-search-input" className="sr-only">
            Cari pakaian, kota, warna, atau kode TR
          </label>
          <Search
            className="w-4 h-4 text-[#3D5451] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="explore-search-input"
            type="search"
            value={query}
            onChange={(e) => onFiltersChange((prev) => ({ ...prev, q: e.target.value }))}
            placeholder="Cari pakaian, kota, warna, atau kode TR-..."
            className="w-full h-11 pl-10 pr-10 rounded-2xl trce-glass text-sm text-[#061716] placeholder:text-[#4D6662] focus:border-[#0F766E] focus:outline-hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => onFiltersChange((prev) => ({ ...prev, q: '' }))}
              aria-label="Bersihkan kata kunci pencarian"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[#3D5451] hover:text-[#061716] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 sm:gap-3 w-full pt-1">
          <ExploreActiveChips
            filters={filters}
            onChange={onFiltersChange}
            onResetAll={onResetAll}
          />

          <button
            type="button"
            onClick={onOpenFilterDrawer}
            data-testid="explore-filter-trigger"
            className="shrink-0 ml-auto inline-flex items-center gap-1 sm:gap-2.5 rounded-xl sm:rounded-2xl trce-glass hover:border-[#0F766E]/45 text-[#061716] px-2.5 sm:px-5 min-h-[32px] sm:min-h-[46px] text-[10.5px] sm:text-[13px] font-bold tracking-normal sm:tracking-wide whitespace-nowrap transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            <span>Filter &amp; Urutkan</span>
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            {activeFilterCount > 0 && (
              <span className="rounded-md sm:rounded-lg bg-[#061716] text-[#FF7A4D] px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-mono font-bold leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
