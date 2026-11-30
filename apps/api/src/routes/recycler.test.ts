import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bearer, createTestApp } from '../test/helpers.js';
import {
  recyclerRepository,
  type RecyclerBatchDetailRow,
  type RecyclerBatchSummaryRow,
} from '../repositories/recycler-repository.js';

describe('Recycler Portal Routes (/v1/recycler/...) (T-204 · R-104 · D1=A)', () => {
  const app = createTestApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const collectorHeaders = {
    Authorization: bearer('collector', 'col_123'),
  };

  const adminHeaders = {
    Authorization: bearer('admin', 'adm_123'),
  };

  const consumerHeaders = {
    Authorization: bearer('consumer', 'usr_123'),
  };

  const sampleBatchSummary: RecyclerBatchSummaryRow = {
    id: 'b0000000-0000-4000-8000-000000000001',
    drop_point_id: 'd0000000-0000-4000-8000-000000000001',
    created_by: 'u0000000-0000-4000-8000-000000000001',
    route: 'recycle_cellulose',
    status: 'handed_over',
    recipient_name: 'PT Sinergi Daur Serat',
    sealed_at: '2026-11-20T08:00:00.000Z',
    handed_over_at: '2026-11-20T10:00:00.000Z',
    created_at: '2026-11-19T10:00:00.000Z',
    drop_point: {
      id: 'd0000000-0000-4000-8000-000000000001',
      name: 'Bank Sampah Dago Mandiri',
      city: 'Bandung',
      address: 'Jl. Dago No. 12',
      contact: null,
    },
    total_items: 5,
  };

  const sampleBatchDetail: RecyclerBatchDetailRow = {
    ...sampleBatchSummary,
    drop_point: {
      id: 'd0000000-0000-4000-8000-000000000001',
      name: 'Bank Sampah Dago Mandiri',
      type: 'bank_sampah',
      address: 'Jl. Dago No. 12',
      city: 'Bandung',
      latitude: -6.9,
      longitude: 107.6,
      accepted_routes: ['recycle_cellulose'],
      opening_hours: '08:00 - 16:00',
      contact: null,
      is_active: true,
      is_verified: true,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
      operator_id: null,
    },
    items: [
      {
        batch_id: 'b0000000-0000-4000-8000-000000000001',
        garment_id: 'g0000000-0000-4000-8000-000000000001',
        added_at: '2026-11-20T07:00:00.000Z',
        garment: {
          id: 'g0000000-0000-4000-8000-000000000001',
          public_code: 'TR-A1B2C3D4',
          owner_id: 'secret_owner_uuid_123',
          name: 'Kemeja Katun Putih',
          category: 'top',
          size: 'L',
          color: 'Putih',
          condition: 'wearable',
          composition_source: 'label',
          fiber_class: 'cellulose_pure',
          verified_at: '2026-11-20T07:00:00.000Z',
          verified_by: 'secret_operator_uuid_456',
          status: 'handed_over',
          note: null,
          photo_path: null,
          label_photo_path: null,
          created_at: '2026-11-19T00:00:00.000Z',
          updated_at: '2026-11-20T10:00:00.000Z',
          deleted_at: null,
          fibers: [
            {
              garment_id: 'g0000000-0000-4000-8000-000000000001',
              fiber_type: 'cotton',
              percentage: 100,
            },
          ],
        },
      },
    ],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(recyclerRepository, 'findOperatorDropPointIds').mockResolvedValue([sampleBatchSummary.drop_point_id]);
  });

  describe('Authentication & Authorization Guards (R-104 · D1=A)', () => {
    it('returns 401 UNAUTHORIZED when calling recycler endpoints without token', async () => {
      const res = await app.request('/v1/recycler/manifests');
      expect(res.status).toBe(401);

      const json = await res.json();
      expect(json.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 403 FORBIDDEN when user has consumer role', async () => {
      const res = await app.request('/v1/recycler/manifests', {
        headers: consumerHeaders,
      });
      expect(res.status).toBe(403);

      const json = await res.json();
      expect(json.error.code).toBe('FORBIDDEN');
    });

    it('returns 200 OK when user has collector role', async () => {
      vi.spyOn(recyclerRepository, 'findRecyclerBatches').mockResolvedValueOnce([sampleBatchSummary]);

      const res = await app.request('/v1/recycler/manifests', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.data.length).toBe(1);
    });

    it('returns 200 OK when user has admin role', async () => {
      vi.spyOn(recyclerRepository, 'findRecyclerBatches').mockResolvedValueOnce([sampleBatchSummary]);

      const res = await app.request('/v1/recycler/manifests', {
        headers: adminHeaders,
      });
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.data.length).toBe(1);
    });
  });

  describe('GET /v1/recycler/manifests', () => {
    it('returns list of sealed/handed_over batches with filter and exact allowlist keys (B4)', async () => {
      vi.spyOn(recyclerRepository, 'findRecyclerBatches').mockResolvedValueOnce([sampleBatchSummary]);

      const res = await app.request('/v1/recycler/manifests?route=recycle_cellulose&status=handed_over', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.data[0].id).toBe(sampleBatchSummary.id);
      expect(json.data[0].route).toBe('recycle_cellulose');
      expect(json.data[0].status).toBe('handed_over');

      // Strict allowlist assertion on manifest list item keys (B4)
      const itemKeys = Object.keys(json.data[0]).sort();
      expect(itemKeys).toEqual([
        'created_at',
        'drop_point',
        'drop_point_id',
        'handed_over_at',
        'id',
        'recipient_name',
        'route',
        'sealed_at',
        'status',
        'total_items',
      ]);
      expect(Object.keys(json.data[0].drop_point).sort()).toEqual([
        'address',
        'city',
        'contact',
        'id',
        'name',
      ]);
      expect(json.data[0].drop_point.contact).toBeNull();
    });

    it('rejects invalid query status (400 validation error)', async () => {
      const res = await app.request('/v1/recycler/manifests?status=open', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /v1/recycler/manifests/:id', () => {
    it('returns 400 for invalid UUID format', async () => {
      const res = await app.request('/v1/recycler/manifests/invalid-uuid', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.error.code).toBe('BAD_REQUEST');
    });

    it('returns 404 if batch not found or not sealed/handed_over', async () => {
      vi.spyOn(recyclerRepository, 'findRecyclerBatchById').mockResolvedValueOnce(null);

      const res = await app.request(`/v1/recycler/manifests/${sampleBatchSummary.id}`, {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(404);

      const json = await res.json();
      expect(json.error.code).toBe('NOT_FOUND');
    });

    it('returns full manifest detail with exact allowlist keys and zero PII (B4)', async () => {
      vi.spyOn(recyclerRepository, 'findRecyclerBatchById').mockResolvedValueOnce(sampleBatchDetail);

      const res = await app.request(`/v1/recycler/manifests/${sampleBatchSummary.id}`, {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.data.id).toBe(sampleBatchSummary.id);
      expect(json.data.aggregate.total_items).toBe(1);
      expect(json.data.aggregate.purity_percentage).toBe(100);
      expect(json.data.aggregate.all_verified).toBe(true);

      // Strict allowlist assertion on top-level detail keys (B4)
      expect(Object.keys(json.data).sort()).toEqual([
        'aggregate',
        'created_at',
        'drop_point',
        'handed_over_at',
        'id',
        'items',
        'recipient_name',
        'route',
        'sealed_at',
        'status',
      ]);
      expect(Object.keys(json.data.drop_point).sort()).toEqual([
        'address',
        'city',
        'contact',
        'id',
        'name',
      ]);
      expect(Object.keys(json.data.aggregate).sort()).toEqual([
        'all_verified',
        'fibers_breakdown',
        'purity_percentage',
        'total_items',
      ]);
      expect(Object.keys(json.data.items[0]).sort()).toEqual([
        'added_at',
        'category',
        'composition_source',
        'condition',
        'fiber_class',
        'fibers',
        'garment_id',
        'name',
        'public_code',
        'verified_at',
      ]);
      expect(Object.keys(json.data.items[0].fibers[0]).sort()).toEqual([
        'fiber_type',
        'percentage',
      ]);

      // Verify ZERO PII leakage
      const stringified = JSON.stringify(json.data);
      expect(stringified).not.toContain('secret_owner_uuid');
      expect(stringified).not.toContain('secret_operator_uuid');
      expect(json.data.items[0]).not.toHaveProperty('owner_id');
      expect(json.data.items[0]).not.toHaveProperty('verified_by');
      expect(json.data.drop_point).not.toHaveProperty('operator_id');
      expect(json.data.drop_point.contact).toBeNull();
    });

    it('returns 404 for unmapped /batches/:id path (alias removed) (C4)', async () => {
      const res = await app.request(`/v1/recycler/batches/${sampleBatchSummary.id}`, {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(404);
    });
  });

  describe('GET /v1/recycler/manifests/:id/export-csv', () => {
    it('returns RFC 4180 CSV with UTF-8 BOM', async () => {
      vi.spyOn(recyclerRepository, 'findRecyclerBatchById').mockResolvedValueOnce(sampleBatchDetail);

      const res = await app.request(`/v1/recycler/manifests/${sampleBatchSummary.id}/export-csv`, {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('text/csv');

      const arrayBuffer = await res.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      // Byte Order Mark (BOM) UTF-8: 0xEF, 0xBB, 0xBF
      expect(bytes[0]).toBe(0xef);
      expect(bytes[1]).toBe(0xbb);
      expect(bytes[2]).toBe(0xbf);

      const csv = new TextDecoder('utf-8').decode(bytes);
      expect(csv).toContain('MANIFEST INBOUND DAUR ULANG TEKSTIL TRCE');
      expect(csv).not.toContain('secret_owner_uuid');
    });
  });

  describe('D7 = A: Scope Isolation by Operator Drop Point', () => {
    it('collector only sees manifests from drop points they operate', async () => {
      vi.spyOn(recyclerRepository, 'findOperatorDropPointIds').mockResolvedValueOnce([sampleBatchSummary.drop_point_id]);
      const findSpy = vi.spyOn(recyclerRepository, 'findRecyclerBatches').mockResolvedValueOnce([sampleBatchSummary]);

      const res = await app.request('/v1/recycler/manifests', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);
      expect(findSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          dropPointIds: [sampleBatchSummary.drop_point_id],
        }),
      );
    });

    it('collector returns 404 when attempting to view manifest of a batch from another drop point', async () => {
      // Collector operates a different drop point
      vi.spyOn(recyclerRepository, 'findOperatorDropPointIds').mockResolvedValueOnce(['dp_other_operator']);
      vi.spyOn(recyclerRepository, 'findRecyclerBatchById').mockResolvedValueOnce(null);

      const res = await app.request(`/v1/recycler/manifests/${sampleBatchSummary.id}`, {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error.code).toBe('NOT_FOUND');
    });

    it('collector without assigned drop point returns empty manifest list ([]) (B4)', async () => {
      // Collector operates no drop point
      vi.spyOn(recyclerRepository, 'findOperatorDropPointIds').mockResolvedValueOnce([]);
      const findSpy = vi.spyOn(recyclerRepository, 'findRecyclerBatches').mockResolvedValueOnce([]);

      const res = await app.request('/v1/recycler/manifests', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toEqual([]);
      expect(findSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          dropPointIds: [],
        }),
      );
    });

    it('collector without assigned drop point returns 404 when querying manifest detail by id (C4)', async () => {
      // Collector operates no drop point
      vi.spyOn(recyclerRepository, 'findOperatorDropPointIds').mockResolvedValueOnce([]);
      vi.spyOn(recyclerRepository, 'findRecyclerBatchById').mockResolvedValueOnce(null);

      const res = await app.request(`/v1/recycler/manifests/${sampleBatchSummary.id}`, {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error.code).toBe('NOT_FOUND');
    });

    it('admin sees manifests across all drop points without dropPointIds restriction', async () => {
      const findSpy = vi.spyOn(recyclerRepository, 'findRecyclerBatches').mockResolvedValueOnce([sampleBatchSummary]);

      const res = await app.request('/v1/recycler/manifests', {
        headers: adminHeaders,
      });
      expect(res.status).toBe(200);
      expect(findSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          dropPointIds: undefined,
        }),
      );
    });
  });
});
