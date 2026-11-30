import { z } from 'zod';
import { FIBER_CLASSES, type FiberClass, type RouteType } from '../enums';

export interface BrandPartner {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  founded_city: string;
  verified_partner: boolean;
  dpp_registered_count: number;
  mono_material_percentage: number;
  take_back_rate: number;
  primary_fiber_class: FiberClass;
  sample_garment_codes: string[];
}

export const createBrandPartnerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: 'Nama merek minimal 2 karakter.' })
    .max(100, { error: 'Nama merek maksimal 100 karakter.' }),
  slug: z
    .string()
    .trim()
    .min(2, { error: 'Slug merek minimal 2 karakter.' })
    .max(80, { error: 'Slug merek maksimal 80 karakter.' })
    .regex(/^[a-z0-9-]+$/, {
      error: 'Slug hanya boleh memuat huruf kecil, angka, dan tanda hubung.',
    })
    .optional(),
  tagline: z
    .string()
    .trim()
    .min(3, { error: 'Tagline minimal 3 karakter.' })
    .max(180, { error: 'Tagline maksimal 180 karakter.' }),
  description: z
    .string()
    .trim()
    .min(10, { error: 'Deskripsi minimal 10 karakter.' })
    .max(1000, { error: 'Deskripsi maksimal 1000 karakter.' }),
  founded_city: z
    .string()
    .trim()
    .min(2, { error: 'Kota asal minimal 2 karakter.' })
    .max(80, { error: 'Kota asal maksimal 80 karakter.' }),
  primary_fiber_class: z.enum(FIBER_CLASSES).default('cellulose_pure'),
  mono_material_percentage: z.coerce.number().int().min(0).max(100).default(85),
  take_back_rate: z.coerce.number().min(0).max(100).default(15),
  dpp_registered_count: z.coerce.number().int().min(0).default(0),
  sample_garment_codes: z.array(z.string().trim().min(3).max(24)).max(10).default([]),
  verified_partner: z.boolean().default(true),
});

export type CreateBrandPartnerInput = z.infer<typeof createBrandPartnerSchema>;

export interface BrandEcoDesignInput {
  name: string;
  fibers: Array<{ fiber_type: import('../enums').FiberType; percentage: number }>;
}

export interface BrandEcoDesignOutput {
  fiber_class: FiberClass;
  mono_material: boolean;
  recyclability_score: 'A' | 'B' | 'C' | 'D';
  recommended_route: RouteType;
  design_recommendation: string;
}
