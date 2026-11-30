import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { env } from '../env.js';
import { bearer, createTestApp } from '../test/helpers.js';
import { garmentRepository, type GarmentDetail } from '../repositories/garment-repository.js';
import {
  dropPointRepository,
  type DropPointRow,
  type HandoverIntentRow,
} from '../repositories/drop-point-repository.js';

describe('Drop Points & Handover Intents Route (/v1/public/drop-points & /v1/garments/:id/...)', () => {
  const app = createTestApp();
  const mockOwnerId = 'owner_usr_55';
  const otherUserId = 'other_usr_99';

  const ownerHeaders = {
    Authorization: bearer('consumer', mockOwnerId),
    'Content-Type': 'application/json',
  };

  const sampleDropPoint1: DropPointRow = {
    id: 'dp_jkt_1',
    name: 'Bank Sampah Induk Berkah Hijau',
    type: 'bank_sampah',
    address: 'Jl. Rawasari Barat No. 12',
    city: 'Jakarta Pusat',
    latitude: -6.1852,
    longitude: 106.8681,
    accepted_routes: ['recycle_cellulose', 'recycle_synthetic', 'downcycle_blend', 'manual_sort'],
    opening_hours: 'Senin - Sabtu: 08:00 - 16:00',
    contact: '0812-3456-7801',
    is_active: true,
    is_verified: false,
    operator_id: null,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
  };

  const sampleDropPoint2: DropPointRow = {
    id: 'dp_bdg_2',
    name: 'Drop Box Tekstil Dago Hijau',
    type: 'drop_box',
    address: 'Jl. Ir. H. Juanda No. 80',
    city: 'Bandung',
    latitude: -6.8905,
    longitude: 107.6105,
    accepted_routes: ['reuse', 'recycle_cellulose'],
    opening_hours: 'Setiap Hari 24 Jam',
    contact: '0812-9988-7766',
    is_active: true,
    is_verified: true,
    operator_id: null,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
  };

  const sampleDropPointRepair: DropPointRow = {
    id: 'dp_jkt_repair',
    name: 'Bengkel Jahit Lestari',
    type: 'repair_workshop',
    address: 'Jl. Senopati No. 44',
    city: 'Jakarta Selatan',
    latitude: -6.2301,
    longitude: 106.8123,
    accepted_routes: ['repair'],
    opening_hours: 'Senin - Jumat 09:00 - 17:00',
    contact: '0813-1122-3344',
    is_active: true,
    is_verified: true,
    operator_id: null,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
  };

  const sampleDropPoints: DropPointRow[] = [
    sampleDropPoint1,
    sampleDropPoint2,
    sampleDropPointRepair,
  ];


  const samplePureCottonGarment: GarmentDetail = {
    id: '123e4567-e89b-12d3-a456-426614175001',
    public_code: 'TR-7X9B2K4M',
    owner_id: mockOwnerId,
    name: 'Kaus Katun Sobek',
    category: 'top',
    size: 'M',
    color: 'Putih',
    condition: 'not_wearable',
    composition_source: 'label',
    fiber_class: 'cellulose_pure',
    verified_at: '2026-11-19T00:00:00.000Z',
    verified_by: null,
    status: 'active',
    note: null,
    photo_path: null,
    label_photo_path: null,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
    deleted_at: null,
    fibers: [{ garment_id: '123e4567-e89b-12d3-a456-426614175001', fiber_type: 'cotton', percentage: 100 }],
    custody_events: [],
  };

  describe('GET /v1/public/drop-points (FR-023)', () => {
    it('returns list of active drop points', async () => {
      vi.spyOn(dropPointRepository, 'findActive').mockResolvedValueOnce(sampleDropPoints);

      const res = await app.request('/v1/public/drop-points');
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data).toHaveLength(3);
      expect(body.meta.total).toBe(3);
    });

    it('filters by route and calculates distances when coordinates are provided', async () => {
      vi.spyOn(dropPointRepository, 'findNearbySpatial').mockResolvedValueOnce(null);
      vi.spyOn(dropPointRepository, 'findActive').mockResolvedValueOnce([sampleDropPoint1, sampleDropPoint2]);

      // Lokasi Jakarta Selatan (-6.2088, 106.8456)
      const res = await app.request(
        '/v1/public/drop-points?route=recycle_cellulose&latitude=-6.2088&longitude=106.8456',
      );
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data).toHaveLength(2);
      // Titik Jakarta harus lebih dekat daripada titik Bandung
      expect(body.data[0].id).toBe('dp_jkt_1');
      expect(typeof body.data[0].distance_km).toBe('number');
      expect(body.data[0].distance_km).toBeLessThan(body.data[1].distance_km);
    });

    it('uses PostGIS spatial search when available (T-203)', async () => {
      vi.spyOn(dropPointRepository, 'findNearbySpatial').mockResolvedValueOnce([
        { ...sampleDropPoint1, distance_km: 1.2 },
      ]);

      const res = await app.request('/v1/public/drop-points?latitude=-6.2&longitude=106.8');
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data).toHaveLength(1);
      expect(body.data[0].distance_km).toBe(1.2);
    });


    it('returns 400 for invalid query parameters', async () => {
      const res = await app.request('/v1/public/drop-points?latitude=999');
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /v1/garments/:id/route (FR-021 & FR-022)', () => {
    it('returns 401 when unauthorized', async () => {
      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/route`);
      expect(res.status).toBe(401);
    });

    it('returns 404 if garment does not exist', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce(null);

      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/route`, {
        headers: ownerHeaders,
      });
      expect(res.status).toBe(404);
    });

    it('returns 404 if garment belongs to another user', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce({
        ...samplePureCottonGarment,
        owner_id: otherUserId,
      });

      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/route`, {
        headers: ownerHeaders,
      });
      expect(res.status).toBe(404);
    });

    it('returns recommended route and matching drop points for the garment', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce(samplePureCottonGarment);
      // Titik kumpul yang menerima rute recycle_cellulose
      vi.spyOn(dropPointRepository, 'findActive').mockResolvedValueOnce([sampleDropPoint1, sampleDropPoint2]);

      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/route`, {
        headers: ownerHeaders,
      });
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.recommendation.route).toBe('recycle_cellulose');
      expect(body.data.recommendation.confidence).toBe('high');
      expect(body.data.drop_points).toHaveLength(2);
      expect(body.data.drop_points[0].accepted_routes).toContain('recycle_cellulose');
    });

  });

  describe('POST /v1/garments/:id/handover-intents (FR-030)', () => {
    it('returns 401 when unauthorized', async () => {
      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/handover-intents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ drop_point_id: 'dp_jkt_1' }),
      });
      expect(res.status).toBe(401);
    });

    it('returns 400 when body is invalid', async () => {
      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/handover-intents`, {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({ drop_point_id: 'not-a-uuid' }),
      });
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 if garment status is already at_drop_point', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce({
        ...samplePureCottonGarment,
        status: 'at_drop_point',
      });

      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/handover-intents`, {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({ drop_point_id: '123e4567-e89b-12d3-a456-426614174099' }),
      });
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error.message).toContain('at_drop_point');
    });

    it('returns 404 if drop point does not exist', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce(samplePureCottonGarment);
      vi.spyOn(dropPointRepository, 'findById').mockResolvedValueOnce(null);

      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/handover-intents`, {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({ drop_point_id: '123e4567-e89b-12d3-a456-426614174099' }),
      });
      expect(res.status).toBe(404);
    });

    it('returns 422 ROUTE_NOT_ACCEPTED if drop point does not accept the recommended route', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce(samplePureCottonGarment);
      // Titik jahit hanya menerima repair, sedangkan pakaian ini rutenya recycle_cellulose
      vi.spyOn(dropPointRepository, 'findById').mockResolvedValueOnce(sampleDropPointRepair);

      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/handover-intents`, {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({ drop_point_id: '123e4567-e89b-12d3-a456-426614174099' }),
      });
      expect(res.status).toBe(422);

      const body = await res.json();
      expect(body.error.code).toBe('ROUTE_NOT_ACCEPTED');
    });

    it('generates 6-digit token, hashes with SHA256 + pepper, and returns token once (201)', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValueOnce(samplePureCottonGarment);
      vi.spyOn(dropPointRepository, 'findById').mockResolvedValueOnce(sampleDropPoint1);


      let capturedIntentInsert: { token_hash: string; expires_at: string } | null = null;
      vi.spyOn(dropPointRepository, 'createHandoverIntent').mockImplementationOnce(async (params) => {
        capturedIntentInsert = {
          token_hash: params.token_hash,
          expires_at: params.expires_at,
        };
        return {
          id: 'intent_123',
          garment_id: params.garment_id,
          owner_id: params.owner_id,
          drop_point_id: params.drop_point_id,
          token_hash: params.token_hash,
          attempts: 0,
          expires_at: params.expires_at,
          used_at: null,
          created_at: new Date().toISOString(),
        } as HandoverIntentRow;
      });

      const res = await app.request(`/v1/garments/${samplePureCottonGarment.id}/handover-intents`, {
        method: 'POST',
        headers: ownerHeaders,
        body: JSON.stringify({ drop_point_id: '123e4567-e89b-12d3-a456-426614174099' }),
      });
      expect(res.status).toBe(201);

      const body = await res.json();
      expect(body.data.token).toMatch(/^\d{6}$/);
      expect(body.data.drop_point.name).toBe('Bank Sampah Induk Berkah Hijau');
      expect(body.data.garment.name).toBe('Kaus Katun Sobek');

      // Verifikasi token hash tersimpan dengan SHA-256 + PEPPER
      expect(capturedIntentInsert).not.toBeNull();
      const expectedHash = createHash('sha256')
        .update(body.data.token + env.HANDOVER_TOKEN_PEPPER)
        .digest('hex');
      expect(capturedIntentInsert!.token_hash).toBe(expectedHash);
    });
  });
});
