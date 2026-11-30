import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../app.js';
import { brandRepository, DEMO_BRANDS } from '../repositories/brand-repository.js';

describe('B2B Brand Routes (/v1/public/brands/...) (T-205)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(brandRepository, 'findAllBrands').mockResolvedValue(DEMO_BRANDS);
    vi.spyOn(brandRepository, 'findBrandBySlug').mockImplementation(async (slug) => {
      return DEMO_BRANDS.find((b) => b.slug === slug.toLowerCase()) ?? null;
    });
  });
  describe('GET /v1/public/brands', () => {
    it('returns list of partner brands with circularity metrics', async () => {
      const res = await app.request('/v1/public/brands');
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.data).toBeDefined();
      expect(Array.isArray(json.data)).toBe(true);
      expect(json.data.length).toBeGreaterThanOrEqual(3);

      const firstBrand = json.data[0];
      expect(firstBrand.slug).toBe('tenun-nusa');
      expect(firstBrand.mono_material_percentage).toBeGreaterThan(0);
      expect(firstBrand.take_back_rate).toBeGreaterThan(0);
    });
  });

  describe('GET /v1/public/brands/:slug', () => {
    it('returns detail for valid brand slug', async () => {
      const res = await app.request('/v1/public/brands/tenun-nusa');
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.data.name).toBe('Tenun Nusa Studio');
      expect(json.data.verified_partner).toBe(true);
      expect(json.data.sample_garment_codes.length).toBeGreaterThan(0);
    });

    it('returns 404 when brand slug is not found', async () => {
      const res = await app.request('/v1/public/brands/non-existent-brand');
      expect(res.status).toBe(404);

      const json = await res.json();
      expect(json.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /v1/public/brands/simulate-design (Eco-Design Assistant)', () => {
    it('evaluates mono-material design as Score A', async () => {
      const res = await app.request('/v1/public/brands/simulate-design', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fibers: [{ fiber_type: 'cotton', percentage: 100 }],
        }),
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data.recyclability_score).toBe('A');
      expect(json.data.mono_material).toBe(true);
      expect(json.data.recommended_route).toBe('recycle_cellulose');
    });

    it('rejects invalid fiber percentages with 400 validation error', async () => {
      const res = await app.request('/v1/public/brands/simulate-design', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fibers: [{ fiber_type: 'cotton', percentage: 150 }],
        }),
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
