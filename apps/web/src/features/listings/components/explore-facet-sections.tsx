'use client';

import * as React from 'react';
import { Check, ChevronDown } from 'lucide-react';
import {
  CATEGORY_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_CLASSES,
  GARMENT_CATEGORIES,
} from '@trce/shared';
import type {
  ExploreFacetCounts,
  ExploreFilters,
  ExploreTypeFilter,
} from '@/features/listings/lib/filter-explore-listings';

interface ExploreFacetSectionsProps {
  idPrefix: string;
  filters: ExploreFilters;
  facets: ExploreFacetCounts;
  onChange: (updater: (prev: ExploreFilters) => ExploreFilters) => void;
}

const toggleValue = <T extends string>(arr: T[], value: T): T[] =>
  arr.includes(value) ? arr.filter((item) => item !== value) : [...arr, value];

function FacetGroup({
  id,
  title,
  defaultOpen = true,
  children,
}: {
  id: string;
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  return (
    <div className="border-t border-[#0F766E]/20">
      <button
        type="button"
        onClick={() => setIsOpen((p) => !p)}
        aria-expanded={isOpen}
        aria-controls={id}
        className="w-full min-h-[48px] py-3 flex items-center justify-between text-left cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
      >
        <span className="text-xs font-extrabold uppercase tracking-wider text-[#061716]">
          {title}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#3D5451] transition-transform ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {isOpen && (
        <div id={id} className="pb-4 space-y-2">
          {children}
        </div>
      )}
    </div>
  );
}

function FacetCheckboxRow({
  label,
  count,
  checked,
  onClick,
}: {
  label: string;
  count: number;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onClick}
      className="w-full min-h-[38px] py-1 flex items-center justify-between gap-2 text-xs text-left cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <span
          aria-hidden="true"
          className={`w-4 h-4 shrink-0 rounded-md border flex items-center justify-center ${checked ? 'bg-[#061716] border-[#061716] text-white' : 'bg-white/80 border-[#0F766E]/45'}`}
        >
          {checked && <Check className="w-3 h-3 stroke-[3]" />}
        </span>
        <span className={`truncate ${checked ? 'font-bold text-[#061716]' : 'text-[#3D5451]'}`}>
          {label}
        </span>
      </span>
      <span className="text-[11px] font-mono text-[#3D5451] shrink-0">({count})</span>
    </button>
  );
}

/**
 * Seksi akordeon facet bergaya Adidas Search untuk sidebar desktop dan drawer mobile.
 */
export function ExploreFacetSections({
  idPrefix,
  filters,
  facets,
  onChange,
}: ExploreFacetSectionsProps) {
  const typeOptions: Array<{ value: ExploreTypeFilter; label: string; count: number }> = [
    { value: 'all', label: 'Semua Penawaran', count: facets.types.all },
    { value: 'swap', label: 'Tukar (Swap)', count: facets.types.swap },
    { value: 'donate', label: 'Donasi Gratis', count: facets.types.donate },
  ];
  const activeCategories = GARMENT_CATEGORIES.filter(
    (c) => facets.categories[c] > 0 || filters.categories.includes(c),
  );
  const activeFibers = FIBER_CLASSES.filter(
    (f) => facets.fiberClasses[f] > 0 || filters.fiberClasses.includes(f),
  );

  return (
    <div className="border-b border-[#0F766E]/20">
      <FacetGroup id={`${idPrefix}-type`} title="Jenis Penawaran">
        {typeOptions.map((opt) => {
          const active = filters.type === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange((prev) => ({ ...prev, type: opt.value }))}
              className="w-full min-h-[38px] py-1 flex items-center justify-between text-xs text-left cursor-pointer hover:text-[#061716] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${active ? 'border-[#061716] bg-[#061716]' : 'border-[#0F766E]/45 bg-white/80'}`}
                >
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A4D]" />}
                </span>
                <span className={active ? 'font-bold text-[#061716]' : 'text-[#3D5451]'}>
                  {opt.label}
                </span>
              </span>
              <span className="text-[11px] font-mono text-[#3D5451]">({opt.count})</span>
            </button>
          );
        })}
      </FacetGroup>

      <FacetGroup id={`${idPrefix}-category`} title="Kategori Pakaian">
        {activeCategories.map((cat) => (
          <FacetCheckboxRow
            key={cat}
            label={CATEGORY_LABELS[cat]}
            count={facets.categories[cat]}
            checked={filters.categories.includes(cat)}
            onClick={() =>
              onChange((prev) => ({ ...prev, categories: toggleValue(prev.categories, cat) }))
            }
          />
        ))}
      </FacetGroup>

      {facets.sizes.length > 0 && (
        <FacetGroup id={`${idPrefix}-size`} title="Ukuran">
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            {facets.sizes.map(({ value }) => {
              const selected = filters.sizes.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, sizes: toggleValue(prev.sizes, value) }))
                  }
                  className={`min-h-[40px] rounded-xl border text-xs font-bold uppercase transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                    selected
                      ? 'bg-[#061716] text-white border-[#061716]'
                      : 'bg-white/75 text-[#061716] border-[#0F766E]/30 hover:border-[#0F766E]'
                  }`}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </FacetGroup>
      )}

      {facets.colors.length > 0 && (
        <FacetGroup id={`${idPrefix}-color`} title="Warna">
          <div className="flex flex-wrap gap-1.5 pt-1">
            {facets.colors.map((opt) => {
              const selected = filters.colors.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, colors: toggleValue(prev.colors, opt.id) }))
                  }
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-full border text-xs transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                    selected
                      ? 'border-2 border-[#0F766E] bg-[#E3F3F0] font-bold text-[#061716]'
                      : 'border-[#0F766E]/30 bg-white/75 text-[#061716] hover:border-[#0F766E]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 rounded-full shrink-0 ${opt.isLight ? 'border border-[#0F766E]/40' : ''}`}
                    style={{ backgroundColor: opt.hex }}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </FacetGroup>
      )}

      <FacetGroup id={`${idPrefix}-fiber`} title="Bahan & Serat">
        {activeFibers.map((fiber) => (
          <FacetCheckboxRow
            key={fiber}
            label={FIBER_CLASS_LABELS[fiber]?.title ?? fiber}
            count={facets.fiberClasses[fiber]}
            checked={filters.fiberClasses.includes(fiber)}
            onClick={() =>
              onChange((prev) => ({ ...prev, fiberClasses: toggleValue(prev.fiberClasses, fiber) }))
            }
          />
        ))}
      </FacetGroup>

      {facets.cities.length > 0 && (
        <FacetGroup id={`${idPrefix}-city`} title="Kota Lokasi" defaultOpen={false}>
          {facets.cities.map(({ value, count }) => (
            <FacetCheckboxRow
              key={value}
              label={value}
              count={count}
              checked={filters.cities.includes(value)}
              onClick={() =>
                onChange((prev) => ({ ...prev, cities: toggleValue(prev.cities, value) }))
              }
            />
          ))}
        </FacetGroup>
      )}
    </div>
  );
}
