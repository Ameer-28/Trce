import { z } from 'zod';
import {
  garmentCategorySchema,
  listingStatusSchema,
  listingTypeSchema,
  requestStatusSchema,
} from '../enums';

export const createListingSchema = z.object({
  garment_id: z.uuid({ error: 'ID pakaian harus berupa UUID yang valid' }),
  type: listingTypeSchema,
  description: z.string().trim().max(300, { error: 'Deskripsi maksimal 300 karakter' }).nullish(),
  city: z
    .string()
    .trim()
    .min(2, { error: 'Kota wajib diisi (minimal 2 karakter)' })
    .max(100, { error: 'Nama kota maksimal 100 karakter' }),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;

export const listingQuerySchema = z.object({
  category: garmentCategorySchema.optional(),
  size: z.string().trim().max(10).optional(),
  city: z.string().trim().max(100).optional(),
  type: listingTypeSchema.optional(),
  fiber_family: z.enum(['cellulose', 'synthetic', 'other', 'blend']).optional(),
  status: listingStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
});

export type ListingQueryInput = z.infer<typeof listingQuerySchema>;

export const createExchangeRequestSchema = z.object({
  message: z.string().trim().max(200, { error: 'Pesan maksimal 200 karakter' }).nullish(),
});

export type CreateExchangeRequestInput = z.infer<typeof createExchangeRequestSchema>;

export const respondExchangeRequestSchema = z.object({
  action: z.enum(['accept', 'decline'], { error: 'Aksi harus berupa accept atau decline' }),
});

export type RespondExchangeRequestInput = z.infer<typeof respondExchangeRequestSchema>;

export const exchangeRequestQuerySchema = z.object({
  status: requestStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
});

export type ExchangeRequestQueryInput = z.infer<typeof exchangeRequestQuerySchema>;
