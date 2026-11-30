'use client';

import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { apiClient, ApiClientError } from '@/lib/api-client';
import type { ListingCardItem } from '@/features/listings/components/listing-card';
import {
  computeExploreFacetCounts,
  DEFAULT_EXPLORE_FILTERS,
  filterAndSortExploreListings,
  type ExploreFilters,
} from '@/features/listings/lib/filter-explore-listings';

import {
  parseExploreFiltersFromParams,
  serializeExploreFiltersToQuery,
} from '@/features/listings/lib/explore-url-params';

interface ListingsApiResponse {
  data: ListingCardItem[];
  meta?: { total?: number };
}

function countActiveFilters(filters: ExploreFilters): number {
  return (
    (filters.q.trim() ? 1 : 0) +
    (filters.type !== 'all' ? 1 : 0) +
    filters.categories.length +
    filters.fiberClasses.length +
    filters.sizes.length +
    filters.colors.length +
    filters.cities.length
  );
}

/**
 * Mengelola state filter katalog, sinkronisasi dua arah dengan URL searchParams,
 * dan pemuatan daftar pakaian publik dari API.
 */
export function useExploreFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const rawSearchString = searchParams.toString();

  const [listings, setListings] = React.useState<ListingCardItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [filters, setFilters] = React.useState<ExploreFilters>(() =>
    parseExploreFiltersFromParams(searchParams),
  );

  // Catat string query yang terakhir disinkronkan agar efek URL -> state dan state -> URL tidak saling menimpa
  const lastUrlStringRef = React.useRef(
    serializeExploreFiltersToQuery(parseExploreFiltersFromParams(searchParams)),
  );

  React.useEffect(() => {
    const parsedFromUrl = parseExploreFiltersFromParams(new URLSearchParams(rawSearchString));
    const normalizedUrlQuery = serializeExploreFiltersToQuery(parsedFromUrl);

    if (normalizedUrlQuery !== lastUrlStringRef.current) {
      lastUrlStringRef.current = normalizedUrlQuery;
      setFilters(parsedFromUrl);
    }
  }, [rawSearchString]);

  React.useEffect(() => {
    const nextQuery = serializeExploreFiltersToQuery(filters);
    if (nextQuery === lastUrlStringRef.current) return;

    const timer = window.setTimeout(
      () => {
        lastUrlStringRef.current = nextQuery;
        router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
      },
      filters.q !== (searchParams.get('q') ?? '') ? 180 : 0,
    );

    return () => window.clearTimeout(timer);
  }, [filters, pathname, router, searchParams]);

  const loadListings = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient<ListingsApiResponse>('/v1/listings?limit=50');
      setListings(response.data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Gagal memuat daftar pakaian dari server.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const facets = React.useMemo(
    () => computeExploreFacetCounts(listings, filters.q),
    [listings, filters.q],
  );
  const filteredListings = React.useMemo(
    () => filterAndSortExploreListings(listings, filters),
    [listings, filters],
  );

  const updateFilters = (updater: (prev: ExploreFilters) => ExploreFilters) => {
    setFilters((prev) => updater(prev));
  };

  const resetAll = () => {
    setFilters(DEFAULT_EXPLORE_FILTERS);
  };

  return {
    filters,
    facets,
    filteredListings,
    activeFilterCount: countActiveFilters(filters),
    isLoading,
    error,
    reload: loadListings,
    updateFilters,
    resetAll,
  };
}
