import { FIBER_CLASSES, GARMENT_CATEGORIES } from '@trce/shared';
import type { FiberClass, GarmentCategory } from '@trce/shared';
import type { ExploreSortOption } from '@/features/listings/lib/sort-explore-listings';
import {
  DEFAULT_EXPLORE_FILTERS,
  type ExploreFilters,
  type ExploreTypeFilter,
} from '@/features/listings/lib/filter-explore-listings';

const VALID_TYPES = new Set<ExploreTypeFilter>(['all', 'swap', 'donate']);
const VALID_SORTS = new Set<ExploreSortOption>(['newest', 'name_asc', 'city_asc']);
const VALID_CATEGORIES = new Set<string>(GARMENT_CATEGORIES);
const VALID_FIBERS = new Set<string>(FIBER_CLASSES);

function parseListParam(params: URLSearchParams, key: string): string[] {
  const rawValues = params.getAll(key);
  const items: string[] = [];
  for (const val of rawValues) {
    for (const part of val.split(',')) {
      const cleaned = part.trim();
      if (cleaned && !items.includes(cleaned)) {
        items.push(cleaned);
      }
    }
  }
  return items;
}

/**
 * Mem-parse parameter URL (/explore?category=bottom&fiber=...) menjadi state ExploreFilters yang valid.
 */
export function parseExploreFiltersFromParams(searchParams: {
  get(name: string): string | null;
  getAll?(name: string): string[];
}): ExploreFilters {
  const params =
    searchParams instanceof URLSearchParams
      ? searchParams
      : new URLSearchParams(
          typeof (searchParams as { toString?: () => string }).toString === 'function'
            ? (searchParams as { toString: () => string }).toString()
            : '',
        );

  const rawType = params.get('type')?.trim() as ExploreTypeFilter | undefined;
  const type: ExploreTypeFilter = rawType && VALID_TYPES.has(rawType) ? rawType : 'all';

  const rawSort = params.get('sort')?.trim() as ExploreSortOption | undefined;
  const sort: ExploreSortOption = rawSort && VALID_SORTS.has(rawSort) ? rawSort : 'newest';

  const categories = parseListParam(params, 'category').filter((c): c is GarmentCategory =>
    VALID_CATEGORIES.has(c),
  );
  const fiberClasses = parseListParam(params, 'fiber').filter((f): f is FiberClass =>
    VALID_FIBERS.has(f),
  );

  return {
    ...DEFAULT_EXPLORE_FILTERS,
    q: params.get('q') ?? '',
    type,
    categories,
    fiberClasses,
    sizes: parseListParam(params, 'size'),
    colors: parseListParam(params, 'color'),
    cities: parseListParam(params, 'city'),
    sort,
  };
}

/**
 * Menserialisasi ExploreFilters aktif menjadi string query URL yang ringkas dan deterministik.
 */
export function serializeExploreFiltersToQuery(filters: ExploreFilters): string {
  const params = new URLSearchParams();

  if (filters.type !== 'all') params.set('type', filters.type);
  if (filters.categories.length > 0) params.set('category', filters.categories.join(','));
  if (filters.fiberClasses.length > 0) params.set('fiber', filters.fiberClasses.join(','));
  if (filters.sizes.length > 0) params.set('size', filters.sizes.join(','));
  if (filters.colors.length > 0) params.set('color', filters.colors.join(','));
  if (filters.cities.length > 0) params.set('city', filters.cities.join(','));
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  if (filters.q.trim()) params.set('q', filters.q.trim());

  return params.toString();
}
