import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRepository } from '../repositories/admin-repository.js';
import { brandRepository } from '../repositories/brand-repository.js';
import { bearer, createTestApp } from '../test/helpers.js';

describe('Admin Routes (/v1/admin/...) (T-103 · FR-050)', () => {
  const app = createTestApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const mockAdminId = 'admin_123e4567-e89b-12d3-a456-426614177001';
  const mockConsumerId = 'consumer_123e4567-e89b-12d3-a456-426614177002';

  const adminHeaders = {
    Authorization: bearer('admin', mockAdminId),
    'Content-Type': 'application/json',
  };

  const consumerHeaders = {
    Authorization: bearer('consumer', mockConsumerId),
    'Content-Type': 'application/json',
  };

  it('rejects access if user is not an admin', async () => {
    const res = await app.request('/v1/admin/drop-points', {
      headers: consumerHeaders,
    });
    expect(res.status).toBe(403);
  });

  it('allows admin to list all drop points', async () => {
    vi.spyOn(adminRepository, 'findAllDropPoints').mockResolvedValueOnce([
      {
        id: 'dp_1',
        name: 'Drop Point Test',
        type: 'bank_sampah',
        address: 'Jl. Merdeka No. 1',
        city: 'Jakarta Pusat',
        latitude: -6.2,
        longitude: 106.8,
        accepted_routes: ['recycle_cellulose'],
        opening_hours: '09:00 - 17:00',
        contact: '08123456789',
        is_active: true,
        is_verified: true,
        operator_id: null,
        created_at: '2026-11-20T00:00:00Z',
        updated_at: '2026-11-20T00:00:00Z',
      },
    ]);

    const res = await app.request('/v1/admin/drop-points', {
      headers: adminHeaders,
    });
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.data).toHaveLength(1);
    expect(body.data[0].name).toBe('Drop Point Test');
  });

  it('allows admin to create a new drop point', async () => {
    const newPoint = {
      name: 'Bank Sampah Baru',
      type: 'bank_sampah' as const,
      address: 'Jl. Sudirman 45',
      city: 'Jakarta Selatan',
      latitude: -6.21,
      longitude: 106.82,
      accepted_routes: ['recycle_cellulose' as const, 'recycle_synthetic' as const],
      opening_hours: '08:00 - 16:00',
      contact: '0811223344',
      is_active: true,
      is_verified: true,
      operator_id: null,
    };

    vi.spyOn(adminRepository, 'createDropPoint').mockResolvedValueOnce({
      ...newPoint,
      id: 'dp_new',
      created_at: '2026-11-20T00:00:00Z',
      updated_at: '2026-11-20T00:00:00Z',
    });

    const res = await app.request('/v1/admin/drop-points', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify(newPoint),
    });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.name).toBe('Bank Sampah Baru');
    expect(body.message).toContain('berhasil');
  });

  it('allows admin to update user role', async () => {
    vi.spyOn(adminRepository, 'updateUserRole').mockResolvedValueOnce({
      id: 'user_target',
      display_name: 'Budi Santoso',
      role: 'collector',
      city: 'Jakarta Selatan',
      created_at: '2026-11-20T00:00:00Z',
      updated_at: '2026-11-20T00:00:00Z',
    });

    const res = await app.request('/v1/admin/users/user_target/role', {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ role: 'collector' }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.role).toBe('collector');
    expect(body.message).toContain('collector');
  });

  it('allows admin to create a new partner brand', async () => {
    vi.spyOn(brandRepository, 'findBrandBySlug').mockResolvedValueOnce(null);
    vi.spyOn(brandRepository, 'createBrand').mockResolvedValueOnce({
      id: 'br_new_1',
      slug: 'serat-karya',
      name: 'Serat Karya',
      tagline: 'Busana Katun Organik Sirkular',
      description: 'Merek lokal fokus pada 100% serat alami yang mudah didaur ulang.',
      founded_city: 'Bandung',
      verified_partner: true,
      dpp_registered_count: 120,
      mono_material_percentage: 90,
      take_back_rate: 20,
      primary_fiber_class: 'cellulose_pure',
      sample_garment_codes: ['TR-2K9M4P7V'],
    });

    const res = await app.request('/v1/admin/brands', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Serat Karya',
        tagline: 'Busana Katun Organik Sirkular',
        description: 'Merek lokal fokus pada 100% serat alami yang mudah didaur ulang.',
        founded_city: 'Bandung',
        primary_fiber_class: 'cellulose_pure',
        mono_material_percentage: 90,
        take_back_rate: 20,
        dpp_registered_count: 120,
        sample_garment_codes: ['TR-2K9M4P7V'],
      }),
    });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.slug).toBe('serat-karya');
    expect(body.message).toContain('Serat Karya');
  });
});
