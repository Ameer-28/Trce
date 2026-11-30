import { describe, expect, it } from 'vitest';
import type { ListingCardItem } from '@/features/listings/components/listing-card';
import {
  computeExploreFacetCounts,
  DEFAULT_EXPLORE_FILTERS,
  filterAndSortExploreListings,
  resolvePrimaryColorFacetId,
} from './filter-explore-listings';

const makeListing = (overrides: Partial<ListingCardItem> & { id: string }): ListingCardItem => ({
  garment_id: `g-${overrides.id}`,
  type: 'swap',
  description: null,
  city: 'Jakarta Selatan',
  status: 'open',
  created_at: '2026-11-20T10:00:00Z',
  owner: { display_name: 'Rina', city: 'Jakarta Selatan' },
  ...overrides,
  garment: {
    public_code: `TR-${overrides.id}`,
    name: 'Kemeja Katun Linen',
    category: 'top',
    size: 'M',
    color: 'Sage Green',
    fiber_class: 'cellulose_pure',
    condition: 'wearable',
    ...overrides.garment,
  },
});

const FIXTURE_LISTINGS: ListingCardItem[] = [
  makeListing({
    id: '1',
    type: 'swap',
    city: 'Jakarta Selatan',
    created_at: '2026-11-22T10:00:00Z',
    garment: {
      public_code: 'TR-Z6FC2T8B',
      name: 'Rok Motif Bunga Vintage Tanpa Label',
      category: 'bottom',
      size: 'M',
      color: 'Cokelat Bunga Merah',
      fiber_class: 'unknown',
      condition: 'wearable',
    },
  }),
  makeListing({
    id: '2',
    type: 'donate',
    city: 'Bandung',
    created_at: '2026-11-23T10:00:00Z',
    garment: {
      public_code: 'TR-5Q6Y3N7J',
      name: 'Blus Rayon Viskosa Bunga Tropis',
      category: 'top',
      size: 'S',
      color: 'Kuning Motif',
      fiber_class: 'cellulose_pure',
      condition: 'wearable',
    },
  }),
  makeListing({
    id: '3',
    type: 'swap',
    city: 'Surabaya',
    created_at: '2026-11-21T10:00:00Z',
    garment: {
      public_code: 'TR-Q47T3J7M',
      name: 'Celana Denim Stretch Biru Indigo',
      category: 'bottom',
      size: '30',
      color: 'Biru Indigo',
      fiber_class: 'blend',
      condition: 'wearable',
    },
  }),
];

describe('filterAndSortExploreListings', () => {
  it('filters across garment name, city, and public code via keyword query q', () => {
    expect(
      filterAndSortExploreListings(FIXTURE_LISTINGS, {
        ...DEFAULT_EXPLORE_FILTERS,
        q: 'denim surabaya',
      }).map((x) => x.id),
    ).toEqual(['3']);

    expect(
      filterAndSortExploreListings(FIXTURE_LISTINGS, {
        ...DEFAULT_EXPLORE_FILTERS,
        q: 'TR-5Q6Y3N7J',
      }).map((x) => x.id),
    ).toEqual(['2']);
  });

  it('supports multi-facet category, size, color swatch, and type filtering', () => {
    const res = filterAndSortExploreListings(FIXTURE_LISTINGS, {
      ...DEFAULT_EXPLORE_FILTERS,
      type: 'swap',
      categories: ['bottom'],
      colors: ['cokelat'],
      sizes: ['M'],
    });
    expect(res.map((x) => x.id)).toEqual(['1']);
  });

  it('maps composite color strings to the primary swatch bucket', () => {
    expect(resolvePrimaryColorFacetId('Cokelat Bunga Merah')).toBe('cokelat');
    expect(resolvePrimaryColorFacetId('Biru Indigo')).toBe('biru');
  });

  it('computes accurate facet counts scoped to active keyword query', () => {
    const counts = computeExploreFacetCounts(FIXTURE_LISTINGS, '');
    expect(counts.types).toEqual({ all: 3, swap: 2, donate: 1 });
    expect(counts.categories.bottom).toBe(2);
    expect(counts.categories.top).toBe(1);
    expect(counts.sizes.map((s) => `${s.value}:${s.count}`)).toEqual(['30:1', 'M:1', 'S:1']);
    expect(counts.colors.map((c) => c.id)).toEqual(['biru', 'cokelat', 'kuning']);
  });
});
