import { createGarmentSchema, type CreateGarmentInput } from '@trce/shared';

export type GarmentFormStep = 1 | 2 | 3;
export type GarmentFormData = CreateGarmentInput;
export { createGarmentSchema };

export interface GarmentFormProps {
  onSuccess?: (createdId: string, publicCode: string) => void;
  onCancel?: () => void;
}

export const COMMON_CARE_PRESETS = [
  '100% Katun',
  '95% Katun, 5% Spandeks',
  '100% Poliester',
  '60% Katun, 40% Poliester',
  '100% Linen',
  '100% Viskosa',
] as const;
