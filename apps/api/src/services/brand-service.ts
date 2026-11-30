import {
  evaluateEcoDesign,
  type BrandEcoDesignOutput,
  type BrandPartner,
  type FiberItem,
} from '@trce/shared';
import { AppError } from '../lib/errors.js';
import { brandRepository, type BrandRepository } from '../repositories/brand-repository.js';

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

  simulateEcoDesign(fibers: FiberItem[]): BrandEcoDesignOutput {
    return evaluateEcoDesign(fibers);
  }
}

export const brandService = new BrandService();
