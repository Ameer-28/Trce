import { describe, expect, it } from 'vitest';
import {
  createGarmentSchema,
  createHandoverIntentSchema,
  createListingSchema,
  fiberItemSchema,
  fiberListSchema,
  publicCodeSchema,
  recyclerManifestQuerySchema,
  submitDropOffSchema,
  updateGarmentSchema,
} from './index';

describe('Zod Schemas', () => {
  describe('Fiber Schemas', () => {
    it('validates a valid fiber item', () => {
      const parsed = fiberItemSchema.safeParse({ fiber_type: 'cotton', percentage: 100 });
      expect(parsed.success).toBe(true);
    });

    it('rejects invalid percentage (< 1 or > 100)', () => {
      expect(fiberItemSchema.safeParse({ fiber_type: 'cotton', percentage: 0 }).success).toBe(
        false,
      );
      expect(fiberItemSchema.safeParse({ fiber_type: 'cotton', percentage: 101 }).success).toBe(
        false,
      );
    });

    it('rejects duplicate fiber types in fiberListSchema', () => {
      const list = [
        { fiber_type: 'cotton', percentage: 50 },
        { fiber_type: 'cotton', percentage: 50 },
      ];
      const parsed = fiberListSchema.safeParse(list);
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.issues[0]?.message).toContain('tidak boleh diduplikasi');
      }
    });

    it('rejects more than 6 fiber types', () => {
      const list = [
        { fiber_type: 'cotton', percentage: 20 },
        { fiber_type: 'linen', percentage: 20 },
        { fiber_type: 'viscose', percentage: 20 },
        { fiber_type: 'polyester', percentage: 20 },
        { fiber_type: 'nylon', percentage: 10 },
        { fiber_type: 'acrylic', percentage: 5 },
        { fiber_type: 'wool', percentage: 5 },
      ];
      expect(fiberListSchema.safeParse(list).success).toBe(false);
    });
  });

  describe('Garment Schemas', () => {
    it('validates valid create garment with label source and 100% sum', () => {
      const valid = {
        name: 'Kemeja Katun Putih',
        category: 'top',
        size: 'L',
        color: 'Putih',
        condition: 'wearable',
        composition_source: 'label',
        fibers: [
          { fiber_type: 'cotton', percentage: 95 },
          { fiber_type: 'polyester', percentage: 5 },
        ],
        note: 'Bahan lembut',
      };
      const result = createGarmentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects create garment with label source when fibers sum is not 100%', () => {
      const invalid = {
        name: 'Kemeja Katun',
        category: 'top',
        condition: 'wearable',
        composition_source: 'label',
        fibers: [{ fiber_type: 'cotton', percentage: 90 }],
      };
      const result = createGarmentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('harus tepat 100%');
      }
    });

    it('rejects create garment with label source when fibers array is empty', () => {
      const invalid = {
        name: 'Kemeja Katun',
        category: 'top',
        condition: 'wearable',
        composition_source: 'label',
        fibers: [],
      };
      const result = createGarmentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain('Rincian serat wajib diisi');
      }
    });

    it('validates create garment with unknown source when fibers is empty', () => {
      const valid = {
        name: 'Celana Bekas',
        category: 'bottom',
        condition: 'repairable',
        composition_source: 'unknown',
        fibers: [],
      };
      const result = createGarmentSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('rejects create garment with unknown source when fibers are provided', () => {
      const invalid = {
        name: 'Celana Bekas',
        category: 'bottom',
        condition: 'repairable',
        composition_source: 'unknown',
        fibers: [{ fiber_type: 'cotton', percentage: 100 }],
      };
      const result = createGarmentSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toContain(
          'tidak boleh memiliki rincian serat',
        );
      }
    });

    it('validates partial update on non-composition fields', () => {
      const update = {
        name: 'Kemeja Katun Biru Diperbaiki',
        condition: 'repairable' as const,
      };
      const result = updateGarmentSchema.safeParse(update);
      expect(result.success).toBe(true);
    });

    it('validates composition update when source and fibers are both provided correctly', () => {
      const update = {
        composition_source: 'label' as const,
        fibers: [{ fiber_type: 'linen' as const, percentage: 100 }],
      };
      const result = updateGarmentSchema.safeParse(update);
      expect(result.success).toBe(true);
    });

    it('rejects partial composition update if only source or only fibers is given', () => {
      const update = {
        composition_source: 'label' as const,
      };
      const result = updateGarmentSchema.safeParse(update);
      expect(result.success).toBe(false);
    });
  });

  describe('Public Code Schema', () => {
    it('accepts valid Crockford Base32 public codes', () => {
      expect(publicCodeSchema.safeParse('TR-3K9M2P4X').success).toBe(true);
      expect(publicCodeSchema.safeParse('TR-01234567').success).toBe(true);
    });

    it('rejects invalid Crockford characters (I, L, O, U, lowercase, symbols)', () => {
      expect(publicCodeSchema.safeParse('TR-3K9M2P4I').success).toBe(false); // 'I' excluded
      expect(publicCodeSchema.safeParse('TR-3K9M2P4L').success).toBe(false); // 'L' excluded
      expect(publicCodeSchema.safeParse('TR-3K9M2P4O').success).toBe(false); // 'O' excluded
      expect(publicCodeSchema.safeParse('TR-3K9M2P4U').success).toBe(false); // 'U' excluded
      expect(publicCodeSchema.safeParse('tr-3k9m2p4x').success).toBe(false); // lowercase
      expect(publicCodeSchema.safeParse('TR-12345').success).toBe(false); // length mismatch
    });
  });

  describe('Listing & Handover Schemas', () => {
    it('validates create listing', () => {
      const valid = {
        garment_id: '123e4567-e89b-12d3-a456-426614174000',
        type: 'swap',
        city: 'Bandung',
        description: 'Tukar dengan jaket ukuran L',
      };
      expect(createListingSchema.safeParse(valid).success).toBe(true);
    });

    it('rejects create listing without city or with invalid uuid', () => {
      expect(
        createListingSchema.safeParse({
          garment_id: 'not-a-uuid',
          type: 'swap',
          city: '',
        }).success,
      ).toBe(false);
    });

    it('validates create handover intent', () => {
      const valid = {
        garment_id: '123e4567-e89b-12d3-a456-426614174000',
        drop_point_id: '123e4567-e89b-12d3-a456-426614174001',
      };
      expect(createHandoverIntentSchema.safeParse(valid).success).toBe(true);
    });

    it('validates submit drop off with 6 digit token', () => {
      const valid = {
        public_code: 'TR-3K9M2P4X',
        token: '482910',
        drop_point_id: '123e4567-e89b-12d3-a456-426614174001',
      };
      expect(submitDropOffSchema.safeParse(valid).success).toBe(true);
    });

    it('rejects invalid drop off token (not 6 digits)', () => {
      const invalid = {
        public_code: 'TR-3K9M2P4X',
        token: '12345',
        drop_point_id: '123e4567-e89b-12d3-a456-426614174001',
      };
      expect(submitDropOffSchema.safeParse(invalid).success).toBe(false);
    });

    it('validates recycler manifest query schema', () => {
      const valid = {
        recipient: 'PT Sinergi Daur Serat',
        route: 'recycle_cellulose',
        status: 'handed_over',
        limit: 10,
      };
      expect(recyclerManifestQuerySchema.safeParse(valid).success).toBe(true);
      expect(recyclerManifestQuerySchema.safeParse({}).success).toBe(true);
      expect(recyclerManifestQuerySchema.safeParse({ status: 'open' }).success).toBe(false);
    });
  });
});
