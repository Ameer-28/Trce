import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../env.js';
import { bearer, createTestApp } from '../test/helpers.js';
import {
  collectorRepository,
  type BatchDetail,
  type BatchSummaryItem,
} from '../repositories/collector-repository.js';
import type { DropPointRow, HandoverIntentRow } from '../repositories/drop-point-repository.js';
import type { GarmentRow } from '../repositories/garment-repository.js';

describe('Collector & Batching Routes (/v1/collector/...)', () => {
  const app = createTestApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const mockCollectorId = 'collector_223e4567-e89b-12d3-a456-426614177002';
  const mockConsumerId = 'consumer_323e4567-e89b-12d3-a456-426614177003';

  const collectorHeaders = {
    Authorization: bearer('collector', mockCollectorId),
    'Content-Type': 'application/json',
  };

  const consumerHeaders = {
    Authorization: bearer('consumer', mockConsumerId),
    'Content-Type': 'application/json',
  };


  const sampleDropPoint: DropPointRow = {
    id: '123e4567-e89b-12d3-a456-426614177001',
    name: 'Bank Sampah Berkah Mandiri',
    type: 'bank_sampah',
    address: 'Jl. Rawasari Barat No. 12',
    city: 'Jakarta Pusat',
    latitude: -6.1852,
    longitude: 106.8681,
    accepted_routes: ['recycle_cellulose', 'downcycle_blend', 'manual_sort'],
    opening_hours: '08:00 - 16:00',
    contact: '0812-3456-7801',
    is_active: true,
    is_verified: true,
    operator_id: mockCollectorId,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
  };


  const sampleGarment: GarmentRow & { fibers: Array<{ garment_id: string; fiber_type: 'cotton'; percentage: number }> } = {
    id: '123e4567-e89b-12d3-a456-426614176001',
    public_code: 'TR-4M9K2X8P',
    owner_id: 'usr_owner_1',
    name: 'Kaus Oblong Katun Sobek',
    category: 'top',
    size: 'L',
    color: 'Hitam',
    condition: 'not_wearable',
    composition_source: 'estimated', // Memerlukan verifikasi oleh collector!
    fiber_class: 'unknown',
    verified_at: null,
    verified_by: null,
    status: 'active',
    note: null,
    photo_path: null,
    label_photo_path: null,
    created_at: '2026-11-19T00:00:00.000Z',
    updated_at: '2026-11-19T00:00:00.000Z',
    deleted_at: null,
    fibers: [{ garment_id: '123e4567-e89b-12d3-a456-426614176001', fiber_type: 'cotton', percentage: 100 }],
  };

  const sampleToken = '654321';
  const sampleTokenHash = createHash('sha256')
    .update(sampleToken + env.HANDOVER_TOKEN_PEPPER)
    .digest('hex');

  const sampleIntent: HandoverIntentRow = {
    id: 'intent_active_1',
    garment_id: sampleGarment.id,
    owner_id: 'usr_owner_1',
    drop_point_id: sampleDropPoint.id,
    token_hash: sampleTokenHash,
    attempts: 0,
    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    used_at: null,
    created_at: new Date().toISOString(),
  };

  describe('Guard role & operator (T-060 · FR-031)', () => {
    it('returns 401 when unauthorized', async () => {
      const res = await app.request('/v1/collector/drop-points');
      expect(res.status).toBe(401);
    });

    it('returns 403 when user is a consumer (not collector or admin)', async () => {
      const res = await app.request('/v1/collector/drop-points', {
        headers: consumerHeaders,
      });
      expect(res.status).toBe(403);
    });

    it('returns 403 if collector tries to inspect at a drop point operated by someone else', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce({
        ...sampleDropPoint,
        operator_id: 'another_collector_id',
      });

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(403);

      const body = await res.json();
      expect(body.error.message).toContain('bukan petugas pengelola');
    });
  });

  describe('Inspect Drop-Off (/v1/collector/inspect)', () => {
    it('returns 404 if garment does not exist', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(null);

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: 'TR-88888888',
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(404);
    });


    it('returns 409 ALREADY_AT_DROP_POINT if garment is already at drop point', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce({
        ...sampleGarment,
        status: 'at_drop_point',
      });

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(409);

      const body = await res.json();
      expect(body.error.code).toBe('ALREADY_AT_DROP_POINT');
    });

    it('returns 404 if no active handover intent exists for the garment', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce(null);

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(404);

      const body = await res.json();
      expect(body.error.message).toContain('Tidak ada kode serah-terima aktif');
    });

    it('returns 410 TOKEN_EXPIRED if handover intent is older than 24h', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce({
        ...sampleIntent,
        expires_at: new Date(Date.now() - 1000).toISOString(), // Expired
      });

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(410);

      const body = await res.json();
      expect(body.error.code).toBe('TOKEN_EXPIRED');
    });

    it('returns 400 INVALID_TOKEN and increments attempts on wrong token', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce(sampleIntent);

      const updateSpy = vi.spyOn(collectorRepository, 'updateIntentAttempts').mockResolvedValueOnce();

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: '999999', // Wrong token
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error.code).toBe('INVALID_TOKEN');
      expect(body.error.message).toContain('Sisa kesempatan: 4');
      expect(updateSpy).toHaveBeenCalledWith(sampleIntent.id, 1, false);
    });

    it('returns 429 TOO_MANY_ATTEMPTS when attempts reach 5', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce({
        ...sampleIntent,
        attempts: 5,
      });

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(429);

      const body = await res.json();
      expect(body.error.code).toBe('TOO_MANY_ATTEMPTS');
    });

    it('successfully inspects and returns garment + recommendation on valid token', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce(sampleIntent);

      const res = await app.request('/v1/collector/inspect', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
        }),
      });
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.garment.public_code).toBe(sampleGarment.public_code);
      expect(body.data.drop_point.id).toBe(sampleDropPoint.id);
      expect(body.data.recommendation).toBeDefined();
    });
  });

  describe('Submit Drop-off & Batching (T-061 · FR-031–033)', () => {
    it('rejects drop-off if unverified initial composition has no collector verification', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce(sampleIntent);

      const res = await app.request('/v1/collector/drop-offs', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
          // Missing composition_source and verified_fibers
        }),
      });
      expect(res.status).toBe(400);

      const body = await res.json();
      expect(body.error.message).toContain('Verifikasi komposisi bahan wajib dilakukan');
    });

    it('rejects with 422 ROUTE_NOT_ACCEPTED if verified route is not accepted by drop point', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce({
        ...sampleDropPoint,
        accepted_routes: ['reuse'], // Only accepts reuse, but this is not_wearable synthetic
      });
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce(sampleIntent);

      const res = await app.request('/v1/collector/drop-offs', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
          composition_source: 'label',
          verified_fibers: [{ fiber_type: 'polyester', percentage: 100 }],
        }),
      });
      expect(res.status).toBe(422);

      const body = await res.json();
      expect(body.error.code).toBe('ROUTE_NOT_ACCEPTED');
    });

    it('successfully executes atomic drop-off RPC, assigns to batch, and returns 201', async () => {
      vi.spyOn(collectorRepository, 'findDropPointById').mockResolvedValueOnce(sampleDropPoint);
      vi.spyOn(collectorRepository, 'findGarmentByPublicCode').mockResolvedValueOnce(sampleGarment);
      vi.spyOn(collectorRepository, 'findActiveIntentByGarmentId').mockResolvedValueOnce(sampleIntent);

      const rpcSpy = vi.spyOn(collectorRepository, 'executeDropOff').mockResolvedValueOnce({
        success: true,
        garment_id: sampleGarment.id,
        batch_id: 'batch_open_cellulose_1',
        status: 'at_drop_point',
      });

      const res = await app.request('/v1/collector/drop-offs', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({
          public_code: sampleGarment.public_code,
          token: sampleToken,
          drop_point_id: sampleDropPoint.id,
          composition_source: 'label',
          verified_fibers: [
            { fiber_type: 'cotton', percentage: 95 },
            { fiber_type: 'linen', percentage: 5 },
          ],
        }),
      });
      expect(res.status).toBe(201);

      const body = await res.json();
      expect(body.data.success).toBe(true);
      expect(body.data.batch_id).toBe('batch_open_cellulose_1');
      expect(body.data.route).toBe('recycle_cellulose');

      expect(rpcSpy).toHaveBeenCalledWith({
        garment_id: sampleGarment.id,
        drop_point_id: sampleDropPoint.id,
        collector_id: mockCollectorId,
        route: 'recycle_cellulose',
        verified: {
          composition_source: 'label',
          fiber_class: 'cellulose_pure',
          fibers: [
            { fiber_type: 'cotton', percentage: 95 },
            { fiber_type: 'linen', percentage: 5 },
          ],
        },
      });
    });
  });

  describe('Batches & Manifest (T-063 · FR-034)', () => {
    const sampleBatchSummary: BatchSummaryItem = {
      id: 'batch_123',
      drop_point_id: sampleDropPoint.id,
      route: 'recycle_cellulose',
      status: 'open',
      recipient_name: null,
      sealed_at: null,
      handed_over_at: null,
      created_by: mockCollectorId,
      created_at: '2026-11-19T00:00:00.000Z',
      drop_point: {
        id: sampleDropPoint.id,
        name: sampleDropPoint.name,
        city: sampleDropPoint.city,
        address: sampleDropPoint.address,
      },
      total_items: 5,
    };

    const sampleBatchDetail: BatchDetail = {
      ...sampleBatchSummary,
      drop_point: sampleDropPoint,
      items: [
        {
          batch_id: 'batch_123',
          garment_id: sampleGarment.id,
          added_at: '2026-11-19T01:00:00.000Z',
          garment: sampleGarment,
        },
      ],
    };

    it('returns list of batches for collector', async () => {
      vi.spyOn(collectorRepository, 'findBatches').mockResolvedValueOnce([sampleBatchSummary]);

      const res = await app.request('/v1/collector/batches', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data).toHaveLength(1);
      expect(body.data[0].id).toBe('batch_123');
    });

    it('returns batch detail and manifest items', async () => {
      vi.spyOn(collectorRepository, 'findBatchById').mockResolvedValueOnce(sampleBatchDetail);

      const res = await app.request('/v1/collector/batches/batch_123', {
        headers: collectorHeaders,
      });
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.data.id).toBe('batch_123');
      expect(body.data.items).toHaveLength(1);
      expect(body.data.items[0].garment.public_code).toBe(sampleGarment.public_code);
    });

    it('seals an open batch with items (T-101 · FR-035)', async () => {
      vi.spyOn(collectorRepository, 'findBatchById').mockResolvedValueOnce(sampleBatchDetail);
      vi.spyOn(collectorRepository, 'sealBatch').mockResolvedValueOnce({
        ...sampleBatchSummary,
        status: 'sealed',
        sealed_at: '2026-11-20T00:00:00.000Z',
      });

      const res = await app.request('/v1/collector/batches/batch_123/seal', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({}),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.message).toContain('berhasil disegel');
      expect(body.data.status).toBe('sealed');
    });

    it('rejects sealing an already sealed batch', async () => {
      vi.spyOn(collectorRepository, 'findBatchById').mockResolvedValueOnce({
        ...sampleBatchDetail,
        status: 'sealed',
      });

      const res = await app.request('/v1/collector/batches/batch_123/seal', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({}),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error.code).toBe('BAD_REQUEST');
      expect(body.error.message).toContain('Hanya batch "open" yang dapat disegel');
    });

    it('rejects sealing an empty batch', async () => {
      vi.spyOn(collectorRepository, 'findBatchById').mockResolvedValueOnce({
        ...sampleBatchDetail,
        items: [],
      });

      const res = await app.request('/v1/collector/batches/batch_123/seal', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({}),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error.code).toBe('BAD_REQUEST');
      expect(body.error.message).toContain('Batch masih kosong');
    });

    it('hands over a sealed batch to recycler (T-101 · FR-035)', async () => {
      vi.spyOn(collectorRepository, 'findBatchById').mockResolvedValueOnce({
        ...sampleBatchDetail,
        status: 'sealed',
        sealed_at: '2026-11-20T00:00:00.000Z',
      });
      vi.spyOn(collectorRepository, 'handoverBatch').mockResolvedValueOnce({
        ...sampleBatchSummary,
        status: 'handed_over',
        recipient_name: 'PT Daur Resik Tekstil',
        handed_over_at: '2026-11-20T01:00:00.000Z',
      });

      const res = await app.request('/v1/collector/batches/batch_123/handover', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({ recipient_name: 'PT Daur Resik Tekstil' }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.message).toContain('PT Daur Resik Tekstil');
      expect(body.data.status).toBe('handed_over');
    });

    it('rejects handover if batch is not sealed yet', async () => {
      vi.spyOn(collectorRepository, 'findBatchById').mockResolvedValueOnce({
        ...sampleBatchDetail,
        status: 'open',
      });

      const res = await app.request('/v1/collector/batches/batch_123/handover', {
        method: 'POST',
        headers: collectorHeaders,
        body: JSON.stringify({ recipient_name: 'PT Daur Resik Tekstil' }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error.code).toBe('BAD_REQUEST');
      expect(body.error.message).toContain('Batch harus berstatus "sealed"');
    });

    it('exports batch manifest as RFC 4180 CSV with UTF-8 BOM (T-102 · FR-034)', async () => {
      vi.spyOn(collectorRepository, 'findBatchById').mockResolvedValueOnce(sampleBatchDetail);

      const res = await app.request('/v1/collector/batches/batch_123/export-csv', {
        headers: collectorHeaders,
      });

      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('text/csv');
      expect(res.headers.get('content-disposition')).toContain('attachment; filename="manifest-batch_12-recycle_cellulose.csv"');

      const arrayBuffer = await res.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      // Byte Order Mark (BOM) UTF-8: 0xEF, 0xBB, 0xBF
      expect(bytes[0]).toBe(0xef);
      expect(bytes[1]).toBe(0xbb);
      expect(bytes[2]).toBe(0xbf);

      const text = new TextDecoder('utf-8').decode(bytes);
      expect(text).toContain('# MANIFEST BATCH SIRKULAR TRCE');
      expect(text).toContain('Kode Publik,Nama Pakaian,Kategori');
      expect(text).toContain(sampleGarment.public_code);
      expect(text).toContain('100% Katun');
    });
  });
});
