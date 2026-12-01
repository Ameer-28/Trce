'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, RefreshCw, Shirt } from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  FIBER_TYPE_LABELS,
  type GarmentCondition,
} from '@trce/shared';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { resolveGarmentPhoto } from '@/lib/garment-photos';
import type { ListingCardItem } from '@/features/listings/components/listing-card';

interface ListingsApiResponse {
  data: ListingCardItem[];
}

function formatCatalogSpec(item: ListingCardItem): string {
  const { fibers, category, color, size } = item.garment;
  const fiberPart =
    fibers && fibers.length > 0
      ? fibers
          .map((f) => `${f.percentage}% ${FIBER_TYPE_LABELS[f.fiber_type] || f.fiber_type}`)
          .join(', ')
      : CATEGORY_LABELS[category] || category;
  const detailPart = color || (size ? `Ukuran ${size}` : item.city);
  return `${fiberPart} • ${detailPart}`;
}

export function LandingCatalogSection() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['landing-catalog'],
    queryFn: () => apiClient<ListingsApiResponse>('/v1/listings?limit=8'),
    staleTime: 30_000,
  });

  const listings = data?.data ?? [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="trce-glass p-5 rounded-3xl space-y-4 animate-pulse">
            <div className="aspect-square rounded-2xl bg-[#0F766E]/20" />
            <div className="h-3 w-2/3 rounded-full bg-[#0F766E]/20" />
            <div className="h-4 w-5/6 rounded-xl bg-[#0F766E]/20" />
            <div className="h-8 w-full rounded-xl bg-[#0F766E]/20" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="trce-glass rounded-3xl p-8 text-center space-y-3" role="alert">
        <p className="text-sm font-semibold text-[#061716]">
          {error instanceof ApiClientError
            ? error.message
            : 'Gagal memuat katalog pakaian terdaftar.'}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <div className="trce-glass rounded-3xl p-10 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#061716] text-[#FF7A4D]">
          <Shirt className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-black uppercase text-[#061716]">
            Belum Ada Pakaian Terdaftar di Bursa
          </h3>
          <p className="text-xs text-[#3D5451] max-w-md mx-auto">
            Daftarkan pakaian dari lemari Anda untuk ditampilkan sebagai katalog sirkular publik.
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex items-center gap-2 rounded-2xl bg-[#061716] text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
        >
          <span>Jelajah Katalog</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#E3F3F0]" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div
      data-testid="landing-catalog-grid"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
    >
      {listings.map((item) => {
        const g = item.garment;
        const photoSrc = resolveGarmentPhoto(g.public_code, g.category, g.photo_url);
        const fiberBadge = FIBER_CLASS_LABELS[g.fiber_class]?.title || g.fiber_class;
        const conditionText =
          CONDITION_LABELS[g.condition as GarmentCondition] ||
          (item.type === 'swap' ? 'Tukar' : 'Donasi');

        return (
          <div
            key={item.id}
            data-testid="landing-catalog-card"
            className="group trce-glass p-5 rounded-3xl flex flex-col justify-between hover:-translate-y-1 hover:border-[#0F766E]/35 transition-[transform,border-color]"
          >
            <div>
              <Link
                href={`/g/${g.public_code}`}
                aria-label={`Lihat foto paspor ${g.name}`}
                className="relative aspect-square bg-white/60 rounded-2xl overflow-hidden mb-4 border border-white/70 block"
              >
                <Image
                  src={photoSrc}
                  alt={`Foto ${g.name}`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  unoptimized={photoSrc.startsWith('http')}
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </Link>
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold text-[#3D5451] mb-1">
                <span>{g.public_code}</span>
                <span className="truncate text-[#061716] bg-[#E3F3F0] px-2 py-0.5 rounded-full font-sans uppercase font-bold">
                  {fiberBadge}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#061716] tracking-tight line-clamp-2">
                {g.name}
              </h3>
              <p className="text-xs text-[#3D5451] mt-0.5 line-clamp-2">
                {formatCatalogSpec(item)}
              </p>
            </div>
            <div className="mt-5 pt-3 border-t border-[#0F766E]/20 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-[#3D5451]">
                {item.type === 'swap' ? 'Tukar' : 'Donasi'} · {conditionText}
              </span>
              <Link
                href={`/g/${g.public_code}`}
                className="text-xs font-bold text-[#061716] hover:underline inline-flex items-center gap-1"
              >
                Paspor <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
