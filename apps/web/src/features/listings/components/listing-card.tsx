'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, HeartHandshake, MapPin, QrCode } from 'lucide-react';
import { CATEGORY_LABELS, FIBER_CLASS_LABELS } from '@trce/shared';
import type { FiberClass, FiberType, GarmentCategory, ListingType } from '@trce/shared';
import { resolveGarmentPhoto } from '@/lib/garment-photos';
import { resolveRoleScopedHref } from '@/lib/roles';

export interface ListingCardItem {
  id: string;
  garment_id: string;
  type: ListingType;
  description: string | null;
  city: string;
  status: string;
  created_at: string;
  garment: {
    public_code: string;
    name: string;
    category: GarmentCategory;
    size: string | null;
    color: string | null;
    fiber_class: FiberClass;
    condition: string;
    photo_url?: string | null;
    fibers?: Array<{ fiber_type: FiberType; percentage: number }>;
  };
  owner: {
    display_name: string;
    city: string | null;
  };
}

interface ListingCardProps {
  listing: ListingCardItem;
  onRequest: (listing: ListingCardItem) => void;
}

/**
 * Kartu listing bergaya katalog editorial Adidas Originals untuk halaman Jelajah.
 * Menampilkan foto studio pakaian, lencana status ikon+teks, spesifikasi serat,
 * tautan ke paspor digital anonim, serta tombol pengajuan permintaan.
 */
export function ListingCard({ listing, onRequest }: ListingCardProps) {
  const pathname = usePathname();
  const isSwap = listing.type === 'swap';
  const photoSrc = resolveGarmentPhoto(
    listing.garment.public_code,
    listing.garment.category,
    listing.garment.photo_url,
  );
  const passportHref = resolveRoleScopedHref({ pathname }, 'garment', listing.garment.public_code);
  const categoryLabel = CATEGORY_LABELS[listing.garment.category] ?? listing.garment.category;
  const fiberTitle =
    FIBER_CLASS_LABELS[listing.garment.fiber_class]?.title ?? listing.garment.fiber_class;

  return (
    <article
      data-testid="listing-card"
      className="group flex flex-col trce-glass rounded-3xl overflow-hidden hover:-translate-y-0.5 hover:border-[#0F766E]/35 transition-all duration-200"
    >
      <Link
        href={passportHref}
        aria-label={`Lihat paspor digital ${listing.garment.name}`}
        className="relative aspect-square w-full overflow-hidden bg-white/50 block focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E]"
      >
        <Image
          src={photoSrc}
          alt={`Foto ${listing.garment.name} — ${categoryLabel}`}
          fill
          sizes="(max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
          unoptimized={photoSrc.startsWith('http')}
          className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />

        <span className="absolute top-3 left-3 z-10 rounded-full bg-white/85 backdrop-blur-md border border-white/70 text-[#061716] px-3 py-1 text-[11px] font-mono font-bold tracking-wider uppercase shadow-xs">
          {listing.garment.public_code}
        </span>

        <span
          className={`absolute bottom-3 left-3 z-10 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md shadow-xs ${
            isSwap
              ? 'bg-white/90 text-[#061716] border border-[#061716]/25'
              : 'bg-[#0F766E]/92 text-white border border-[#E3F3F0]/45'
          }`}
        >
          {isSwap ? (
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{isSwap ? 'Tukar' : 'Donasi'}</span>
        </span>
      </Link>

      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-[#3D5451]">
          <span className="uppercase tracking-wide">{categoryLabel}</span>
          <span className="truncate font-semibold text-[#061716]">{fiberTitle}</span>
        </div>

        <h2 className="mt-2 text-sm sm:text-base lg:text-[17px] font-bold text-[#061716] leading-snug line-clamp-2 min-h-[2.75rem]">
          {listing.garment.name}
        </h2>

        <p className="mt-1 text-xs sm:text-[13px] text-[#3D5451] line-clamp-1">
          Ukuran {listing.garment.size || '-'} · {listing.garment.color || 'Warna Netral'}
        </p>

        <div className="mt-2 flex items-center justify-between gap-2 text-xs sm:text-[13px] text-[#3D5451]">
          <span className="inline-flex items-center gap-1 font-medium text-[#061716] truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#3D5451]" aria-hidden="true" />
            <span className="truncate">{listing.city}</span>
          </span>
          <span className="hidden sm:inline truncate text-[#3D5451]">
            {listing.owner.display_name}
          </span>
        </div>

        <div className="mt-auto pt-4 flex flex-col sm:flex-row gap-2">
          <Link
            href={passportHref}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0F766E]/35 bg-white/70 hover:bg-white hover:border-[#0F766E]/50 text-[#061716] px-3.5 min-h-[46px] text-xs font-bold uppercase tracking-wider transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] shrink-0"
          >
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Paspor</span>
          </Link>

          <button
            type="button"
            onClick={() => onRequest(listing)}
            className="flex-1 inline-flex items-center justify-center rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] text-white px-3.5 min-h-[46px] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            Ajukan Permintaan
          </button>
        </div>
      </div>
    </article>
  );
}
