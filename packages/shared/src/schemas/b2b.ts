import type { FiberClass, RouteType } from '../enums';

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
