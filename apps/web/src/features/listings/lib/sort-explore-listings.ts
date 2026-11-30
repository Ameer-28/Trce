import type { ListingCardItem } from '@/features/listings/components/listing-card';

export type ExploreSortOption = 'newest' | 'city_asc' | 'name_asc';

/**
 * Mengurutkan daftar pakaian terbuka secara deterministik sesuai pilihan pengguna.
 */
export function sortExploreListings(
  items: ListingCardItem[],
  sortOrder: ExploreSortOption,
): ListingCardItem[] {
  const copy = [...items];
  if (sortOrder === 'city_asc') {
    return copy.sort((a, b) => a.city.localeCompare(b.city, 'id'));
  }
  if (sortOrder === 'name_asc') {
    return copy.sort((a, b) => a.garment.name.localeCompare(b.garment.name, 'id'));
  }
  return copy.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}
