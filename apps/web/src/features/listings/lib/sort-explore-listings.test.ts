import { describe, expect, it } from 'vitest';
import type { ListingCardItem } from '@/features/listings/components/listing-card';
import { sortExploreListings } from './sort-explore-listings';

const makeItem = (id: string, name: string, city: string, createdAt: string): ListingCardItem => ({
  id,
  garment_id: `garment-${id}`,
  type: 'swap',
  description: null,
  city,
  status: 'open',
  created_at: createdAt,
  garment: {
    public_code: `TR-${id}`,
    name,
    category: 'top',
    size: 'M',
    color: 'Olive',
    fiber_class: 'cellulose_pure',
    condition: 'wearable',
  },
  owner: {
    display_name: 'Pemilik Demo',
    city,
  },
});

describe('sortExploreListings', () => {
  const sample: ListingCardItem[] = [
    makeItem('1', 'Syal Rajut', 'Surabaya', '2026-11-20T10:00:00Z'),
    makeItem('2', 'Blus Tropis', 'Bandung', '2026-11-22T10:00:00Z'),
    makeItem('3', 'Atasan Linen', 'Jakarta', '2026-11-21T10:00:00Z'),
  ];

  it('sorts newest first without mutating input array', () => {
    const sorted = sortExploreListings(sample, 'newest');
    expect(sorted.map((item) => item.id)).toEqual(['2', '3', '1']);
    expect(sample.map((item) => item.id)).toEqual(['1', '2', '3']);
  });

  it('sorts by city alphabetically', () => {
    const sorted = sortExploreListings(sample, 'city_asc');
    expect(sorted.map((item) => item.city)).toEqual(['Bandung', 'Jakarta', 'Surabaya']);
  });

  it('sorts by garment name alphabetically', () => {
    const sorted = sortExploreListings(sample, 'name_asc');
    expect(sorted.map((item) => item.garment.name)).toEqual([
      'Atasan Linen',
      'Blus Tropis',
      'Syal Rajut',
    ]);
  });
});
