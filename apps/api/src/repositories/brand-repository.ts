import type { BrandPartner } from '@trce/shared';

export const DEMO_BRANDS: BrandPartner[] = [
  {
    id: 'br_tenun_nusa',
    slug: 'tenun-nusa',
    name: 'Tenun Nusa Studio',
    tagline: 'Pakaian Katun & Linen Alami Berkelanjutan dengan Desain Sirkular',
    description:
      'Merek pakaian lokal berbasis di Bandung yang memproduksi kemeja, kaus combed, dan pakaian kasual dengan komitmen 100% serat mono-material untuk mendukung fasilitas daur ulang serat mekanis di hilir.',
    founded_city: 'Bandung',
    verified_partner: true,
    dpp_registered_count: 1420,
    mono_material_percentage: 88,
    take_back_rate: 24.5,
    primary_fiber_class: 'cellulose_pure',
    sample_garment_codes: ['TR-2K9M4P7V', 'TR-3N8V5X9Q', 'TR-A1B2C3D4'],
  },
  {
    id: 'br_sirkular_active',
    slug: 'sirkular-active',
    name: 'Sirkular Activewear',
    tagline: 'Pakaian Olahraga Performa Tinggi Berbasis Poliester Monofilamen',
    description:
      'Pelopor activewear di Jakarta Selatan yang mendesain jersey dan legging tanpa campuran elastane konvensional, memungkinkan pakaian sintetis didaur ulang kembali menjadi serat rPET tanpa merusak pisau shredder.',
    founded_city: 'Jakarta Selatan',
    verified_partner: true,
    dpp_registered_count: 980,
    mono_material_percentage: 92,
    take_back_rate: 31.2,
    primary_fiber_class: 'synthetic_pure',
    sample_garment_codes: ['TR-5M6K3J8H', 'TR-6K5J4H7G'],
  },
  {
    id: 'br_bumi_denim',
    slug: 'bumi-denim',
    name: 'Bumi Denim & Co.',
    tagline: 'Denim Kaku 100% Katun Murni Tanpa Campuran Serat Sintetis',
    description:
      'Spesialis denim asal Yogyakarta dengan prinsip zero-blend: tidak menggunakan campuran stretch elastane sehingga jeans bekas pakai dapat langsung diproses kembali menjadi serat katun daur ulang bermutu tinggi.',
    founded_city: 'Yogyakarta',
    verified_partner: true,
    dpp_registered_count: 750,
    mono_material_percentage: 84,
    take_back_rate: 18.0,
    primary_fiber_class: 'cellulose_pure',
    sample_garment_codes: ['TR-7J4H5G6F', 'TR-8H3G6F5E'],
  },
];

export class BrandRepository {
  async findAllBrands(): Promise<BrandPartner[]> {
    return DEMO_BRANDS;
  }

  async findBrandBySlug(slug: string): Promise<BrandPartner | null> {
    const brand = DEMO_BRANDS.find((b) => b.slug.toLowerCase() === slug.toLowerCase());
    return brand || null;
  }
}

export const brandRepository = new BrandRepository();
