import { z } from 'zod';
import { batchStatusSchema, compositionSourceSchema, routeTypeSchema } from '../enums';
import { fiberListSchema } from './fiber';

import { publicCodeSchema } from './garment';

export const createHandoverIntentSchema = z.object({
  garment_id: z.uuid({ error: 'ID pakaian harus berupa UUID yang valid' }),
  drop_point_id: z.uuid({ error: 'ID titik kumpul harus berupa UUID yang valid' }),
});

export type CreateHandoverIntentInput = z.infer<typeof createHandoverIntentSchema>;

export const createHandoverIntentBodySchema = z.object({
  drop_point_id: z.uuid({ error: 'ID titik kumpul harus berupa UUID yang valid' }),
});

export type CreateHandoverIntentBodyInput = z.infer<typeof createHandoverIntentBodySchema>;

export const inspectDropOffSchema = z.object({
  public_code: publicCodeSchema,
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { error: 'Token serah terima harus berupa 6 angka' }),
  drop_point_id: z.uuid({ error: 'ID titik kumpul harus berupa UUID yang valid' }),
});

export type InspectDropOffInput = z.infer<typeof inspectDropOffSchema>;



export const submitDropOffSchema = z
  .object({
    public_code: publicCodeSchema,
    token: z
      .string()
      .trim()
      .regex(/^\d{6}$/, { error: 'Token serah terima harus berupa 6 angka' }),
    drop_point_id: z.uuid({ error: 'ID titik kumpul harus berupa UUID yang valid' }),
    composition_source: compositionSourceSchema.optional(),
    verified_fibers: fiberListSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.composition_source !== undefined || data.verified_fibers !== undefined) {
      if (data.composition_source === undefined || data.verified_fibers === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sumber komposisi dan daftar serat verifikasi harus diisi bersamaan',
          path: ['verified_fibers'],
        });
        return;
      }
      if (data.composition_source === 'unknown') {
        if (data.verified_fibers.length > 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Komposisi tidak diketahui tidak boleh memiliki rincian serat',
            path: ['verified_fibers'],
          });
        }
      } else {
        if (data.verified_fibers.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Rincian serat verifikasi wajib diisi jika sumber adalah label atau perkiraan',
            path: ['verified_fibers'],
          });
          return;
        }
        const sum = data.verified_fibers.reduce((acc, curr) => acc + curr.percentage, 0);
        if (sum !== 100) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Total persentase serat verifikasi harus tepat 100% (saat ini ${sum}%)`,
            path: ['verified_fibers'],
          });
        }
      }
    }
  });

export type SubmitDropOffInput = z.infer<typeof submitDropOffSchema>;

export const dropPointQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  city: z.string().trim().optional(),
  route: routeTypeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type DropPointQueryInput = z.infer<typeof dropPointQuerySchema>;

export interface DropPointItem {
  id: string;
  name: string;
  type: import('../enums').DropPointType;
  address: string | null;
  city: string;
  latitude: number;
  longitude: number;
  accepted_routes: import('../enums').RouteType[];
  opening_hours: string | null;
  contact: string | null;
  is_active: boolean;
  is_verified: boolean;
  distance_km?: number;
}


export const sealBatchSchema = z.object({
  recipient_name: z
    .string()
    .trim()
    .min(2, { error: 'Nama penerima minimal 2 karakter' })
    .max(100, { error: 'Nama penerima maksimal 100 karakter' })
    .optional(),
});

export type SealBatchInput = z.infer<typeof sealBatchSchema>;

export const handoverBatchSchema = z.object({
  recipient_name: z
    .string()
    .trim()
    .min(2, { error: 'Nama mitra/penerima daur ulang minimal 2 karakter' })
    .max(100, { error: 'Nama mitra/penerima daur ulang maksimal 100 karakter' }),
});

export type HandoverBatchInput = z.infer<typeof handoverBatchSchema>;

export const batchQuerySchema = z.object({
  drop_point_id: z.uuid({ error: 'ID titik kumpul harus berupa UUID yang valid' }).optional(),
  status: batchStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type BatchQueryInput = z.infer<typeof batchQuerySchema>;

export const recyclerManifestQuerySchema = z.object({
  recipient: z.string().trim().optional(),
  route: routeTypeSchema.optional(),
  status: z.enum(['sealed', 'handed_over']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type RecyclerManifestQuery = z.infer<typeof recyclerManifestQuerySchema>;
export type RecyclerManifestQueryInput = z.input<typeof recyclerManifestQuerySchema>;

export interface RecyclerBatchAggregate {
  total_items: number;
  purity_percentage: number;
  all_verified: boolean;
  fibers_breakdown: Array<{
    fiber_type: string;
    percentage: number;
  }>;
}

export interface RecyclerBatchDetail {
  id: string;
  route: import('../enums').RouteType;
  status: import('../enums').BatchStatus;
  recipient_name: string | null;
  sealed_at: string | null;
  handed_over_at: string | null;
  created_at: string;
  drop_point: {
    id: string;
    name: string;
    city: string;
    address: string | null;
    contact: string | null;
  };
  aggregate: RecyclerBatchAggregate;
  items: Array<{
    garment_id: string;
    public_code: string;
    name: string;
    category: import('../enums').GarmentCategory;
    condition: import('../enums').GarmentCondition;
    fiber_class: import('../enums').FiberClass;
    composition_source: import('../enums').CompositionSource;
    verified_at: string | null;
    added_at: string;
    fibers: Array<{
      fiber_type: import('../enums').FiberType;
      percentage: number;
    }>;
  }>;
}

export interface RecyclerBatchSummaryItem {
  id: string;
  drop_point_id: string;
  route: import('../enums').RouteType;
  status: import('../enums').BatchStatus;
  recipient_name: string | null;
  sealed_at: string | null;
  handed_over_at: string | null;
  created_at: string;
  drop_point: {
    id: string;
    name: string;
    city: string;
    address: string | null;
    contact: string | null;
  };
  total_items?: number;
}

