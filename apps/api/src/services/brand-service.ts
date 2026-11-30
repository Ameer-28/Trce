import {
  evaluateEcoDesign,
  type BrandEcoDesignOutput,
  type BrandPartner,
  type CreateBrandPartnerInput,
  type FiberItem,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import { brandRepository, type BrandRepository } from '../repositories/brand-repository.js';

function slugifyBrandName(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return base.length >= 2 ? base : `brand-${Date.now()}`;
}

export class BrandService {
  constructor(private readonly repo: BrandRepository = brandRepository) {}

  async getBrands(): Promise<BrandPartner[]> {
    return this.repo.findAllBrands();
  }

  async getBrandDetail(slug: string): Promise<BrandPartner> {
    const brand = await this.repo.findBrandBySlug(slug);
    if (!brand) {
      throw new AppError('NOT_FOUND', 404, `Merek mitra "${slug}" tidak ditemukan.`);
    }
    return brand;
  }

  async createBrand(input: CreateBrandPartnerInput): Promise<BrandPartner> {
    const slug = (input.slug ?? slugifyBrandName(input.name)).toLowerCase();
    const existing = await this.repo.findBrandBySlug(slug);
    if (existing) {
      throw new AppError('CONFLICT', 409, `Mitra merek dengan slug "${slug}" sudah terdaftar.`);
    }

    return this.repo.createBrand({
      slug,
      name: input.name,
      tagline: input.tagline,
      description: input.description,
      founded_city: input.founded_city,
      verified_partner: input.verified_partner,
      dpp_registered_count: input.dpp_registered_count,
      mono_material_percentage: input.mono_material_percentage,
      take_back_rate: input.take_back_rate,
      primary_fiber_class: input.primary_fiber_class,
      sample_garment_codes: input.sample_garment_codes,
    });
  }

  simulateEcoDesign(fibers: FiberItem[]): BrandEcoDesignOutput {
    return evaluateEcoDesign(fibers);
  }
}

export const brandService = new BrandService();
