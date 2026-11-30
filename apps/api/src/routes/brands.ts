import { Hono } from 'hono';
import { z } from 'zod';
import { fiberListSchema } from '@trce/shared';
import { brandService } from '../services/brand-service.js';
import { validate } from '../lib/validation.js';

export const brandsRoute = new Hono();

// GET /v1/public/brands
brandsRoute.get('/', async (c) => {
  const brands = await brandService.getBrands();
  return c.json({
    data: brands,
  });
});

const simulateDesignSchema = z.object({
  fibers: fiberListSchema,
});

// POST /v1/public/brands/simulate-design (Asisten Desain Sirkular B2B)
brandsRoute.post(
  '/simulate-design',
  validate('json', simulateDesignSchema),
  async (c) => {
    const { fibers } = c.req.valid('json');
    const evaluation = brandService.simulateEcoDesign(fibers);
    return c.json({
      data: evaluation,
    });
  },
);

// GET /v1/public/brands/:slug
brandsRoute.get('/:slug', async (c) => {
  const slug = c.req.param('slug');
  const brand = await brandService.getBrandDetail(slug);
  return c.json({
    data: brand,
  });
});
