'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { CATEGORY_LABELS, FIBER_CLASS_LABELS } from '@trce/shared';
import {
  COLOR_FACET_OPTIONS,
  type ExploreFilters,
} from '@/features/listings/lib/filter-explore-listings';

interface ExploreActiveChipsProps {
  filters: ExploreFilters;
  onChange: (updater: (prev: ExploreFilters) => ExploreFilters) => void;
  onResetAll: () => void;
}

interface ChipItem {
  key: string;
  label: string;
  onRemove: () => void;
}

/**
 * Daftar tag/chip filter aktif di atas grid produk bergaya halaman /search Adidas.
 */
export function ExploreActiveChips({ filters, onChange, onResetAll }: ExploreActiveChipsProps) {
  const chips: ChipItem[] = [];

  if (filters.q.trim()) {
    chips.push({
      key: 'q',
      label: `Pencarian: "${filters.q.trim()}"`,
      onRemove: () => onChange((prev) => ({ ...prev, q: '' })),
    });
  }
  if (filters.type !== 'all') {
    chips.push({
      key: 'type',
      label: filters.type === 'swap' ? 'Tukar (Swap)' : 'Donasi',
      onRemove: () => onChange((prev) => ({ ...prev, type: 'all' })),
    });
  }
  for (const cat of filters.categories) {
    chips.push({
      key: `cat-${cat}`,
      label: CATEGORY_LABELS[cat] ?? cat,
      onRemove: () =>
        onChange((prev) => ({ ...prev, categories: prev.categories.filter((c) => c !== cat) })),
    });
  }
  for (const size of filters.sizes) {
    chips.push({
      key: `size-${size}`,
      label: `Ukuran ${size}`,
      onRemove: () =>
        onChange((prev) => ({ ...prev, sizes: prev.sizes.filter((s) => s !== size) })),
    });
  }
  for (const colorId of filters.colors) {
    const colorLabel = COLOR_FACET_OPTIONS.find((c) => c.id === colorId)?.label ?? colorId;
    chips.push({
      key: `color-${colorId}`,
      label: `Warna: ${colorLabel}`,
      onRemove: () =>
        onChange((prev) => ({ ...prev, colors: prev.colors.filter((c) => c !== colorId) })),
    });
  }
  for (const fiber of filters.fiberClasses) {
    chips.push({
      key: `fiber-${fiber}`,
      label: FIBER_CLASS_LABELS[fiber]?.title ?? fiber,
      onRemove: () =>
        onChange((prev) => ({
          ...prev,
          fiberClasses: prev.fiberClasses.filter((f) => f !== fiber),
        })),
    });
  }
  for (const city of filters.cities) {
    chips.push({
      key: `city-${city}`,
      label: `Kota: ${city}`,
      onRemove: () =>
        onChange((prev) => ({ ...prev, cities: prev.cities.filter((c) => c !== city) })),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div
      data-testid="explore-active-chips"
      className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1 overflow-x-auto sm:overflow-visible sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          aria-label={`Hapus filter ${chip.label}`}
          className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full trce-glass hover:border-[#0F766E]/45 text-[#061716] px-2 sm:px-3.5 min-h-[26px] sm:min-h-[40px] text-[10px] sm:text-xs font-semibold cursor-pointer transition-all shrink-0 whitespace-nowrap focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
        >
          <span className="truncate max-w-[96px] sm:max-w-none">{chip.label}</span>
          <X className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-[#3D5451]" aria-hidden="true" />
        </button>
      ))}

      <button
        type="button"
        onClick={onResetAll}
        className="text-[10px] sm:text-xs font-bold sm:uppercase tracking-normal sm:tracking-wider text-[#061716] underline underline-offset-4 hover:text-[#3D5451] px-1 sm:px-2 min-h-[26px] sm:min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
      >
        Hapus Semua
      </button>
    </div>
  );
}
