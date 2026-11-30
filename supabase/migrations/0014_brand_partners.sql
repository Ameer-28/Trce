-- Migration 0014: Brand partners table for Admin B2B management and public directory

create table if not exists public.brand_partners (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text not null,
  description text not null,
  founded_city text not null,
  verified_partner boolean not null default true,
  dpp_registered_count integer not null default 0 check (dpp_registered_count >= 0),
  mono_material_percentage integer not null default 0 check (mono_material_percentage between 0 and 100),
  take_back_rate numeric(5,2) not null default 0 check (take_back_rate >= 0 and take_back_rate <= 100),
  primary_fiber_class public.fiber_class not null default 'cellulose_pure',
  sample_garment_codes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brand_partners enable row level security;

insert into public.brand_partners (
  slug,
  name,
  tagline,
  description,
  founded_city,
  verified_partner,
  dpp_registered_count,
  mono_material_percentage,
  take_back_rate,
  primary_fiber_class,
  sample_garment_codes
) values
  (
    'tenun-nusa',
    'Tenun Nusa Studio',
    'Pakaian Katun & Linen Alami Berkelanjutan dengan Desain Sirkular',
    'Merek pakaian lokal berbasis di Bandung yang memproduksi kemeja, kaus combed, dan pakaian kasual dengan komitmen 100% serat mono-material untuk mendukung fasilitas daur ulang serat mekanis di hilir.',
    'Bandung',
    true,
    1420,
    88,
    24.5,
    'cellulose_pure',
    array['TR-2K9M4P7V', 'TR-3N8V5X9Q', 'TR-A1B2C3D4']
  ),
  (
    'sirkular-active',
    'Sirkular Activewear',
    'Pakaian Olahraga Performa Tinggi Berbasis Poliester Monofilamen',
    'Pelopor activewear di Jakarta Selatan yang mendesain jersey dan legging tanpa campuran elastane konvensional, memungkinkan pakaian sintetis didaur ulang kembali menjadi serat rPET tanpa merusak pisau shredder.',
    'Jakarta Selatan',
    true,
    980,
    92,
    31.2,
    'synthetic_pure',
    array['TR-5M6K3J8H', 'TR-6K5J4H7G']
  ),
  (
    'bumi-denim',
    'Bumi Denim & Co.',
    'Denim Kaku 100% Katun Murni Tanpa Campuran Serat Sintetis',
    'Spesialis denim asal Yogyakarta dengan prinsip zero-blend: tidak menggunakan campuran stretch elastane sehingga jeans bekas pakai dapat langsung diproses kembali menjadi serat katun daur ulang bermutu tinggi.',
    'Yogyakarta',
    true,
    750,
    84,
    18.0,
    'cellulose_pure',
    array['TR-7J4H5G6F', 'TR-8H3G6F5E']
  )
on conflict (slug) do nothing;
