'use client';

import * as React from 'react';
import gsap from 'gsap';
import { X } from 'lucide-react';
import type {
  ExploreFacetCounts,
  ExploreFilters,
} from '@/features/listings/lib/filter-explore-listings';
import type { ExploreSortOption } from '@/features/listings/lib/sort-explore-listings';
import { ExploreFacetSections } from '@/features/listings/components/explore-facet-sections';

interface ExploreFilterDrawerProps {
  isOpen: boolean;
  filters: ExploreFilters;
  facets: ExploreFacetCounts;
  totalFiltered: number;
  onClose: () => void;
  onChange: (updater: (prev: ExploreFilters) => ExploreFilters) => void;
  onResetAll: () => void;
}

const SORT_OPTIONS: Array<{ value: ExploreSortOption; label: string }> = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'name_asc', label: 'Nama A–Z' },
  { value: 'city_asc', label: 'Kota A–Z' },
];

/**
 * Laci filter & pengurutan slide-over yang muncul dari sisi kanan layar
 * dengan kunci scroll halaman latar (kompatibel dengan Lenis) agar scroll internal drawer mulus.
 */
export function ExploreFilterDrawer({
  isOpen,
  filters,
  facets,
  totalFiltered,
  onClose,
  onChange,
  onResetAll,
}: ExploreFilterDrawerProps) {
  const panelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.dispatchEvent(new CustomEvent('trce:scroll-lock', { detail: { locked: true } }));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.dispatchEvent(new CustomEvent('trce:scroll-lock', { detail: { locked: false } }));
    };
  }, [isOpen, onClose]);

  React.useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!isOpen || !panel) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: 0.28, ease: 'power3.out' });
    }, panel);
    return () => ctx.revert();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filter dan urutkan pakaian"
      data-lenis-prevent
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#061716]/50 backdrop-blur-xs"
      />

      <div
        ref={panelRef}
        className="relative z-10 w-full max-w-sm sm:max-w-[400px] h-dvh max-h-dvh overflow-hidden trce-page-bg flex flex-col shadow-2xl border-l border-[#0F766E]/30 rounded-l-3xl"
      >
        <div className="px-5 py-4 border-b border-[#0F766E]/25 flex items-center justify-between gap-2 trce-glass-header shrink-0">
          <h2 className="text-sm font-black uppercase tracking-wider text-[#061716]">
            Filter &amp; Urutkan
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetAll}
              className="text-xs font-bold uppercase tracking-wider text-[#3D5451] hover:text-[#061716] underline underline-offset-4 px-2 min-h-[44px] cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel filter"
              className="w-11 h-11 rounded-xl flex items-center justify-center text-[#061716] hover:bg-[#0F766E]/15 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          data-lenis-prevent
          data-testid="explore-filter-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-5"
        >
          <div className="space-y-2">
            <span className="block text-xs font-extrabold uppercase tracking-wider text-[#061716]">
              Urutkan Hasil
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {SORT_OPTIONS.map((opt) => {
                const selected = filters.sort === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange((prev) => ({ ...prev, sort: opt.value }))}
                    className={`min-h-[40px] px-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#061716] text-white border-[#061716]'
                        : 'bg-white/75 text-[#061716] border-[#0F766E]/30 hover:border-[#0F766E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <ExploreFacetSections
            idPrefix="drawer-facet"
            filters={filters}
            facets={facets}
            onChange={onChange}
          />
        </div>

        <div className="p-4 border-t border-[#0F766E]/25 trce-glass-header shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            Terapkan ({totalFiltered} Pakaian)
          </button>
        </div>
      </div>
    </div>
  );
}
