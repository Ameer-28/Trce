import { describe, expect, it, vi } from 'vitest';
import { bearer, createTestApp } from '../test/helpers.js';
import { garmentRepository, type GarmentDetail } from '../repositories/garment-repository.js';

describe('Garments Route (/v1/garments & /v1/public/garments)', () => {
  const app = createTestApp();
  const mockOwnerId = 'usr_123';
  const authHeaders = {
    Authorization: bearer('consumer', mockOwnerId),
    'Content-Type': 'application/json',
  };

  const sampleGarment: GarmentDetail = {
    id: 'garment_abc_1',
    public_code: 'TR-3K9M2P4X',
    owner_id: mockOwnerId,
    name: 'Kemeja Katun Putih',
    category: 'top',
    size: 'L',
    color: 'Putih',
    condition: 'wearable',
    composition_source: 'label',
    fiber_class: 'cellulose_pure',
    verified_at: null,
    verified_by: null,
    status: 'active',
    note: 'Kemeja kerja katun',
    photo_path: null,
    label_photo_path: null,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
    deleted_at: null,
    fibers: [
      {
        garment_id: 'garment_abc_1',
        fiber_type: 'cotton',
        percentage: 100,
      },
    ],
    custody_events: [
      {
        id: 1,
        garment_id: 'garment_abc_1',
        event_type: 'created',
        actor_id: mockOwnerId,
        from_owner_id: null,
        to_owner_id: mockOwnerId,
        drop_point_id: null,
        batch_id: null,
        metadata: { initial: true },
        created_at: '2026-11-19T00:00:00.000Z',
      },
    ],
  };

  describe('POST /v1/garments', () => {
    it('returns 401 when unauthorized', async () => {
      const res = await app.request('/v1/garments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.status).toBe(401);
    });

    it('returns 400 when validation fails (fiber sum != 100)', async () => {
      const res = await app.request('/v1/garments', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: 'Kemeja Katun',
          category: 'top',
          condition: 'wearable',
          composition_source: 'label',
          fibers: [{ fiber_type: 'cotton', percentage: 80 }], // total 80%
        }),
      });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.code).toBe('VALIDATION_ERROR');
    });

    it('creates garment successfully with 201 status and server-calculated fiber_class', async () => {
      vi.spyOn(garmentRepository, 'existsByPublicCode').mockResolvedValue(false);
      vi.spyOn(garmentRepository, 'create').mockResolvedValue(sampleGarment);
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);

      const res = await app.request('/v1/garments', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: 'Kemeja Katun Putih',
          category: 'top',
          size: 'L',
          color: 'Putih',
          condition: 'wearable',
          composition_source: 'label',
          fibers: [{ fiber_type: 'cotton', percentage: 100 }],
        }),
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data.public_code).toBe('TR-3K9M2P4X');
      expect(json.data.fiber_class).toBe('cellulose_pure');
      expect(json.data.recommendation.route).toBe('reuse');
      expect(json.data.recommendation.confidence).toBe('high');
    });
  });

  describe('GET /v1/garments', () => {
    it('returns list of garments for current user', async () => {
      vi.spyOn(garmentRepository, 'findByOwner').mockResolvedValue({
        items: [sampleGarment],
        total: 1,
      });

      const res = await app.request('/v1/garments?status=active', {
        headers: authHeaders,
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toHaveLength(1);
      expect(json.data[0].id).toBe('garment_abc_1');
      expect(json.data[0].recommendation).toBeDefined();
    });
  });

  describe('GET /v1/garments/:id', () => {
    it('returns 404 when garment does not exist', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(null);

      const res = await app.request('/v1/garments/nonexistent_id', {
        headers: authHeaders,
      });

      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error.code).toBe('NOT_FOUND');
    });

    it('returns 403 when garment belongs to another user', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue({
        ...sampleGarment,
        owner_id: 'other_user_456',
      });

      const res = await app.request('/v1/garments/garment_abc_1', {
        headers: authHeaders,
      });

      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.error.code).toBe('FORBIDDEN');
    });

    it('returns 200 with garment detail for owner', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);

      const res = await app.request('/v1/garments/garment_abc_1', {
        headers: authHeaders,
      });

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data.id).toBe('garment_abc_1');
      expect(json.data.fibers).toHaveLength(1);
    });
  });

  describe('PATCH /v1/garments/:id', () => {
    it('returns 400 if garment is not in active or listed status', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue({
        ...sampleGarment,
        status: 'at_drop_point',
      });

      const res = await app.request('/v1/garments/garment_abc_1', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ name: 'Nama Baru' }),
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('tidak dapat diubah');
    });

    it('updates basic fields successfully when active', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);
      vi.spyOn(garmentRepository, 'updateBasic').mockResolvedValue({
        ...sampleGarment,
        name: 'Kemeja Katun Putih (Diperbarui)',
      });

      const res = await app.request('/v1/garments/garment_abc_1', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ name: 'Kemeja Katun Putih (Diperbarui)' }),
      });

      expect(res.status).toBe(200);
    });
  });

  describe('DELETE /v1/garments/:id', () => {
    it('returns 400 when trying to delete listed garment', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue({
        ...sampleGarment,
        status: 'listed',
      });

      const res = await app.request('/v1/garments/garment_abc_1', {
        method: 'DELETE',
        headers: authHeaders,
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('Hanya pakaian dengan status aktif');
    });

    it('soft deletes active garment successfully', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);
      const softDeleteSpy = vi.spyOn(garmentRepository, 'softDelete').mockResolvedValue();

      const res = await app.request('/v1/garments/garment_abc_1', {
        method: 'DELETE',
        headers: authHeaders,
      });

      expect(res.status).toBe(200);
      expect(softDeleteSpy).toHaveBeenCalledWith('garment_abc_1');
    });

    it('rejects photo upload if caller is not the owner (403)', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);

      const formData = new FormData();
      const file = new File([new Uint8Array([1, 2, 3])], 'photo.jpg', { type: 'image/jpeg' });
      formData.append('file', file);
      formData.append('type', 'photo');

      const res = await app.request('/v1/garments/garment_abc_1/photos', {
        method: 'POST',
        headers: {
          Authorization: bearer('consumer', 'stranger_user'),
        },
        body: formData,
      });

      expect(res.status).toBe(403);
    });

    it('rejects photo upload if file exceeds 3 MB (400)', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);

      const largeBuffer = new Uint8Array(3.5 * 1024 * 1024);
      const file = new File([largeBuffer], 'large.jpg', { type: 'image/jpeg' });
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'photo');

      const res = await app.request('/v1/garments/garment_abc_1/photos', {
        method: 'POST',
        headers: {
          Authorization: bearer('consumer', mockOwnerId),
        },
        body: formData,
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('3 MB');
    });

    it('rejects photo upload if mime type is unsupported (400)', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);

      const file = new File([new Uint8Array([1, 2, 3])], 'doc.pdf', { type: 'application/pdf' });
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'photo');

      const res = await app.request('/v1/garments/garment_abc_1/photos', {
        method: 'POST',
        headers: {
          Authorization: bearer('consumer', mockOwnerId),
        },
        body: formData,
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('Format berkas tidak didukung');
    });

    it('successfully uploads photo and returns signed URL (201 · T-100 · FR-015)', async () => {
      vi.spyOn(garmentRepository, 'findById').mockResolvedValue(sampleGarment);
      const uploadSpy = vi.spyOn(garmentRepository, 'uploadPhotoToStorage').mockResolvedValue();
      const updateSpy = vi.spyOn(garmentRepository, 'updatePhotos').mockResolvedValue();
      vi.spyOn(garmentRepository, 'createSignedPhotoUrl').mockResolvedValue('https://storage.supabase.co/signed/photo.jpg');

      const file = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'shirt.jpg', { type: 'image/jpeg' });
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'photo');

      const res = await app.request('/v1/garments/garment_abc_1/photos', {
        method: 'POST',
        headers: {
          Authorization: bearer('consumer', mockOwnerId),
        },
        body: formData,
      });

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data.signed_url).toContain('https://storage.supabase.co');
      expect(uploadSpy).toHaveBeenCalled();
      expect(updateSpy).toHaveBeenCalled();
    });
  });

  describe('GET /v1/public/garments/:code (Public Passport & Anonymization)', () => {
    it('returns 400 for invalid public code format', async () => {
      const res = await app.request('/v1/public/garments/INVALID-CODE');
      expect(res.status).toBe(400);
    });

    it('returns 404 when public code is not found', async () => {
      vi.spyOn(garmentRepository, 'findByPublicCode').mockResolvedValue(null);

      const res = await app.request('/v1/public/garments/TR-3K9M2P4X');
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error.code).toBe('NOT_FOUND');
    });

    it('returns 200 with anonymized timeline and without user IDs', async () => {
      vi.spyOn(garmentRepository, 'findByPublicCode').mockResolvedValue(sampleGarment);

      const res = await app.request('/v1/public/garments/TR-3K9M2P4X');
      expect(res.status).toBe(200);
      const json = await res.json();

      // Ensure public payload is returned
      expect(json.data.public_code).toBe('TR-3K9M2P4X');
      expect(json.data.name).toBe('Kemeja Katun Putih');
      expect(json.data.fiber_class).toBe('cellulose_pure');

      // CRITICAL: Ensure no sensitive user IDs are exposed
      expect(json.data.owner_id).toBeUndefined();
      expect(json.data.deleted_at).toBeUndefined();

      // Timeline must be anonymized
      expect(json.data.timeline).toHaveLength(1);
      expect(json.data.timeline[0].actor_label).toBe('Pemilik Pertama');
      expect(json.data.timeline[0].actor_id).toBeUndefined();
      expect(json.data.timeline[0].from_owner_id).toBeUndefined();
      expect(json.data.timeline[0].to_owner_id).toBeUndefined();
    });
  });
});
