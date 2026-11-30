import { z } from 'zod';
import {
  compositionSourceSchema,
  garmentCategorySchema,
  garmentConditionSchema,
  garmentStatusSchema,
} from '../enums';
import { fiberListSchema } from './fiber';

export const publicCodeSchema = z
  .string()
  .trim()
  .regex(/^TR-[0-9A-HJKMNP-TV-Z]{8}$/, {
    error: 'Format kode publik harus sesuai format TR-XXXXXXXX (Crockford base32)',
  });

export const createGarmentSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: 'Nama pakaian minimal 2 karakter' })
      .max(80, { error: 'Nama pakaian maksimal 80 karakter' }),
    category: garmentCategorySchema,
    size: z.string().trim().max(10, { error: 'Ukuran maksimal 10 karakter' }).nullish(),
    color: z.string().trim().max(30, { error: 'Warna maksimal 30 karakter' }).nullish(),
    condition: garmentConditionSchema,
    composition_source: compositionSourceSchema,
    fibers: fiberListSchema.default([]),
    note: z.string().trim().max(300, { error: 'Catatan maksimal 300 karakter' }).nullish(),
  })
  .superRefine((data, ctx) => {
    const { composition_source, fibers } = data;
    if (composition_source === 'unknown') {
      if (fibers && fibers.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Pakaian dengan sumber tidak diketahui tidak boleh memiliki rincian serat',
          path: ['fibers'],
        });
      }
    } else {
      if (!fibers || fibers.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Rincian serat wajib diisi jika sumber adalah label atau perkiraan',
          path: ['fibers'],
        });
        return;
      }
      const sum = fibers.reduce((acc, curr) => acc + curr.percentage, 0);
      if (sum !== 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Total persentase serat harus tepat 100% (saat ini ${sum}%)`,
          path: ['fibers'],
        });
      }
    }
  });

export type CreateGarmentInput = z.infer<typeof createGarmentSchema>;

export const updateGarmentSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: 'Nama pakaian minimal 2 karakter' })
      .max(80, { error: 'Nama pakaian maksimal 80 karakter' })
      .optional(),
    category: garmentCategorySchema.optional(),
    size: z.string().trim().max(10, { error: 'Ukuran maksimal 10 karakter' }).nullish(),
    color: z.string().trim().max(30, { error: 'Warna maksimal 30 karakter' }).nullish(),
    condition: garmentConditionSchema.optional(),
    composition_source: compositionSourceSchema.optional(),
    fibers: fiberListSchema.optional(),
    note: z.string().trim().max(300, { error: 'Catatan maksimal 300 karakter' }).nullish(),
  })
  .superRefine((data, ctx) => {
    if (data.composition_source !== undefined || data.fibers !== undefined) {
      if (data.composition_source === undefined || data.fibers === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sumber komposisi dan daftar serat harus diperbarui bersamaan',
          path: ['fibers'],
        });
        return;
      }
      if (data.composition_source === 'unknown') {
        if (data.fibers.length > 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Pakaian dengan sumber tidak diketahui tidak boleh memiliki rincian serat',
            path: ['fibers'],
          });
        }
      } else {
        if (data.fibers.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Rincian serat wajib diisi jika sumber adalah label atau perkiraan',
            path: ['fibers'],
          });
          return;
        }
        const sum = data.fibers.reduce((acc, curr) => acc + curr.percentage, 0);
        if (sum !== 100) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Total persentase serat harus tepat 100% (saat ini ${sum}%)`,
            path: ['fibers'],
          });
        }
      }
    }
  });

export type UpdateGarmentInput = z.infer<typeof updateGarmentSchema>;

export const garmentQuerySchema = z.object({
  status: garmentStatusSchema.optional(),
  search: z.string().trim().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
});

export type GarmentQueryInput = z.infer<typeof garmentQuerySchema>;
