import { z } from 'zod';
import { dropPointTypeSchema, routeTypeSchema, userRoleSchema } from '../enums';

export const createDropPointSchema = z.object({
  name: z.string().trim().min(3, { error: 'Nama titik kumpul minimal 3 karakter' }).max(100),
  type: dropPointTypeSchema,
  address: z.string().trim().min(5, { error: 'Alamat minimal 5 karakter' }).max(255).nullable().optional(),
  city: z.string().trim().min(2, { error: 'Kota minimal 2 karakter' }).max(50),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  accepted_routes: z.array(routeTypeSchema).min(1, { error: 'Pilih minimal satu rute yang diterima' }),
  opening_hours: z.string().trim().max(100).nullable().optional(),
  contact: z.string().trim().max(100).nullable().optional(),
  is_active: z.boolean().default(true),
  is_verified: z.boolean().default(true),
  operator_id: z.uuid().nullable().optional(),
});

export type CreateDropPointInput = z.infer<typeof createDropPointSchema>;

export const updateDropPointSchema = createDropPointSchema.partial();
export type UpdateDropPointInput = z.infer<typeof updateDropPointSchema>;

export const updateUserRoleSchema = z.object({
  role: userRoleSchema,
});

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
