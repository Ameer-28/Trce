import {
  CATEGORY_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_CLASSES,
  GARMENT_CATEGORIES,
} from '@trce/shared';
import type { FiberClass, GarmentCategory } from '@trce/shared';
import type { ListingCardItem } from '@/features/listings/components/listing-card';
import type { ExploreSortOption } from '@/features/listings/lib/sort-explore-listings';

export type ExploreTypeFilter = 'all' | 'swap' | 'donate';

export interface ExploreFilters {
  q: string;
  type: ExploreTypeFilter;
  categories: GarmentCategory[];
  fiberClasses: FiberClass[];
  sizes: string[];
  colors: string[];
  cities: string[];
  sort: ExploreSortOption;
}

export const DEFAULT_EXPLORE_FILTERS: ExploreFilters = {
  q: '',
  type: 'all',
  categories: [],
  fiberClasses: [],
  sizes: [],
  colors: [],
  cities: [],
  sort: 'newest',
};

export interface ColorFacetOption {
  id: string;
  label: string;
  hex: string;
  isLight?: boolean;
  keywords: string[];
}

export const COLOR_FACET_OPTIONS: ColorFacetOption[] = [
  { id: 'hitam', label: 'Hitam', hex: '#1c1917', keywords: ['hitam', 'black'] },
  {
    id: 'putih',
    label: 'Putih',
    hex: '#f5f5f4',
    isLight: true,
    keywords: ['putih', 'white', 'cream', 'krem'],
  },
  {
    id: 'biru',
    label: 'Biru / Indigo',
    hex: '#1e3a5f',
    keywords: ['indigo', 'navy', 'dongker', 'biru', 'blue'],
  },
  { id: 'merah', label: 'Merah', hex: '#b91c1c', keywords: ['merah', 'red', 'marun'] },
  { id: 'cokelat', label: 'Cokelat', hex: '#5c4033', keywords: ['cokelat', 'coklat', 'brown'] },
  { id: 'olive', label: 'Olive', hex: '#556b2f', keywords: ['olive', 'zaitun'] },
  { id: 'hijau', label: 'Hijau / Sage', hex: '#5b7a5e', keywords: ['sage', 'hijau', 'green'] },
  {
    id: 'kuning',
    label: 'Kuning',
    hex: '#ca8a04',
    keywords: ['kuning', 'yellow', 'mustard', 'ochre'],
  },
  { id: 'abu', label: 'Abu-abu', hex: '#78716c', keywords: ['abu', 'grey', 'gray', 'slate'] },
];

/**
 * Resolves the primary color bucket ID for facet matching (earliest matched keyword wins).
 */
export function resolvePrimaryColorFacetId(color: string | null): string | null {
  const normalized = (color || '').toLowerCase();
  if (!normalized) return null;

  let best: { idx: number; id: string } | null = null;
  for (const option of COLOR_FACET_OPTIONS) {
    for (const kw of option.keywords) {
      const idx = normalized.indexOf(kw);
      if (idx !== -1 && (best === null || idx < best.idx)) {
        best = { idx, id: option.id };
      }
    }
  }
  return best?.id ?? null;
}

export function matchesSearchQuery(item: ListingCardItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const categoryLabel = CATEGORY_LABELS[item.garment.category] ?? '';
  const fiberTitle = FIBER_CLASS_LABELS[item.garment.fiber_class]?.title ?? '';
  const searchable = [
    item.garment.name,
    item.garment.public_code,
    item.garment.color || '',
    item.garment.size || '',
    categoryLabel,
    fiberTitle,
    item.city,
    item.description || '',
  ]
    .join(' ')
    .toLowerCase();

  return q.split(/\s+/).every((token) => searchable.includes(token));
}

export function filterAndSortExploreListings(
  items: ListingCardItem[],
  filters: ExploreFilters,
): ListingCardItem[] {
  const filtered = items.filter((item) => {
    if (!matchesSearchQuery(item, filters.q)) return false;
    if (filters.type !== 'all' && item.type !== filters.type) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(item.garment.category)) {
      return false;
    }
    if (
      filters.fiberClasses.length > 0 &&
      !filters.fiberClasses.includes(item.garment.fiber_class)
    ) {
      return false;
    }
    if (filters.sizes.length > 0) {
      const sizeVal = (item.garment.size || '').trim();
      if (!filters.sizes.includes(sizeVal)) return false;
    }
    if (filters.colors.length > 0) {
      const colorBucket = resolvePrimaryColorFacetId(item.garment.color);
      if (!colorBucket || !filters.colors.includes(colorBucket)) return false;
    }
    if (filters.cities.length > 0 && !filters.cities.includes(item.city)) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (filters.sort === 'city_asc') {
    return sorted.sort((a, b) => a.city.localeCompare(b.city, 'id'));
  }
  if (filters.sort === 'name_asc') {
    return sorted.sort((a, b) => a.garment.name.localeCompare(b.garment.name, 'id'));
  }
  return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export interface ExploreFacetCounts {
  types: Record<ExploreTypeFilter, number>;
  categories: Record<GarmentCategory, number>;
  fiberClasses: Record<FiberClass, number>;
  sizes: Array<{ value: string; count: number }>;
  colors: Array<ColorFacetOption & { count: number }>;
  cities: Array<{ value: string; count: number }>;
}

/**
 * Computes live facet counts from query-matched listings so Adidas-style filter accordions
 * always reflect accurate inventory availability.
 */
export function computeExploreFacetCounts(
  items: ListingCardItem[],
  query: string,
): ExploreFacetCounts {
  const scoped = items.filter((item) => matchesSearchQuery(item, query));

  const categories = Object.fromEntries(GARMENT_CATEGORIES.map((c) => [c, 0])) as Record<
    GarmentCategory,
    number
  >;
  const fiberClasses = Object.fromEntries(FIBER_CLASSES.map((f) => [f, 0])) as Record<
    FiberClass,
    number
  >;

  const sizeMap = new Map<string, number>();
  const colorMap = new Map<string, number>();
  const cityMap = new Map<string, number>();

  let swapCount = 0;
  let donateCount = 0;

  for (const item of scoped) {
    if (item.type === 'swap') swapCount++;
    if (item.type === 'donate') donateCount++;

    categories[item.garment.category] = (categories[item.garment.category] ?? 0) + 1;
    fiberClasses[item.garment.fiber_class] = (fiberClasses[item.garment.fiber_class] ?? 0) + 1;

    const size = (item.garment.size || '').trim();
    if (size) sizeMap.set(size, (sizeMap.get(size) ?? 0) + 1);

    const colorId = resolvePrimaryColorFacetId(item.garment.color);
    if (colorId) colorMap.set(colorId, (colorMap.get(colorId) ?? 0) + 1);

    if (item.city) cityMap.set(item.city, (cityMap.get(item.city) ?? 0) + 1);
  }

  return {
    types: { all: scoped.length, swap: swapCount, donate: donateCount },
    categories,
    fiberClasses,
    sizes: Array.from(sizeMap.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value, 'id')),
    colors: COLOR_FACET_OPTIONS.map((opt) => ({
      ...opt,
      count: colorMap.get(opt.id) ?? 0,
    })).filter((opt) => opt.count > 0),
    cities: Array.from(cityMap.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => a.value.localeCompare(b.value, 'id')),
  };
}
