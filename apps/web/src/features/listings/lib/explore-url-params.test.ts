import { describe, expect, it } from 'vitest';
import { DEFAULT_EXPLORE_FILTERS } from './filter-explore-listings';
import {
  parseExploreFiltersFromParams,
  serializeExploreFiltersToQuery,
} from './explore-url-params';

describe('Explore URL Filter Sync Utilities', () => {
  it('mem-parse category, fiber, type, dan query valid sambil mengabaikan nilai tidak dikenal', () => {
    const params = new URLSearchParams(
      'type=swap&category=bottom,invalid&fiber=cellulose_pure&q=denim&sort=city_asc',
    );
    const parsed = parseExploreFiltersFromParams(params);

    expect(parsed).toEqual({
      ...DEFAULT_EXPLORE_FILTERS,
      type: 'swap',
      categories: ['bottom'],
      fiberClasses: ['cellulose_pure'],
      q: 'denim',
      sort: 'city_asc',
    });
  });

  it('menghasilkan string query ringkas dan mengosongkan parameter default', () => {
    expect(serializeExploreFiltersToQuery(DEFAULT_EXPLORE_FILTERS)).toBe('');

    const query = serializeExploreFiltersToQuery({
      ...DEFAULT_EXPLORE_FILTERS,
      categories: ['bottom'],
      fiberClasses: ['blend'],
      q: 'celana',
    });
    expect(query).toBe('category=bottom&fiber=blend&q=celana');
  });
});
