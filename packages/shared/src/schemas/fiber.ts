import { z } from 'zod';
import { fiberTypeSchema } from '../enums';

export const fiberItemSchema = z.object({
  fiber_type: fiberTypeSchema,
  percentage: z
    .number()
    .int({ error: 'Persentase harus berupa bilangan bulat' })
    .min(1, { error: 'Persentase minimal 1%' })
    .max(100, { error: 'Persentase maksimal 100%' }),
});

export type FiberItem = z.infer<typeof fiberItemSchema>;

/**
 * Validasi kumpulan serat:
 * - Maksimal 6 baris serat
 * - Tidak boleh ada jenis serat yang duplikat
 */
export const fiberListSchema = z
  .array(fiberItemSchema)
  .max(6, { error: 'Maksimal 6 jenis serat' })
  .superRefine((fibers, ctx) => {
    const seen = new Set<string>();
    for (const [i, item] of fibers.entries()) {
      if (seen.has(item.fiber_type)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Jenis serat ${item.fiber_type} tidak boleh diduplikasi`,
          path: [i, 'fiber_type'],
        });
      }
      seen.add(item.fiber_type);
    }
  });
