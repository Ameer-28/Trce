import { describe, expect, it } from 'vitest';
import { getActiveMockRole, MOCK_USERS } from './use-me';

describe('use-me & Mock Role Adapter (T-079 / Spec 9)', () => {
  it('MOCK_USERS menyediakan data profil lengkap untuk tiap peran', () => {
    expect(MOCK_USERS.consumer.role).toBe('consumer');
    expect(MOCK_USERS.consumer.email).toBe('consumer@trce.demo');

    expect(MOCK_USERS.collector.role).toBe('collector');
    expect(MOCK_USERS.collector.email).toBe('collector@trce.demo');
    // Mock collector memiliki data titik kumpul miliknya (Spec 9)
    expect(MOCK_USERS.collector.operator_drop_point_name).toBe('Bank Sampah Induk Berkah Hijau');

    expect(MOCK_USERS.admin.role).toBe('admin');
    expect(MOCK_USERS.admin.email).toBe('admin@trce.demo');
  });

  it('getActiveMockRole aman saat dieksekusi di server/SSR tanpa window', () => {
    // Di lingkungan Node tanpa window, aman mengembalikan null
    expect(getActiveMockRole()).toBe(null);
  });
});
