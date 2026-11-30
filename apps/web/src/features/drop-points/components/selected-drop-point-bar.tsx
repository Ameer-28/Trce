'use client';

import React from 'react';
import Link from 'next/link';
import {
  DROP_POINT_TYPE_LABELS,
  ROUTE_LABELS,
  type DropPointItem,
  type RouteType,
} from '@trce/shared';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/lib/use-me';

export interface SelectedDropPointBarProps {
  point: DropPointItem;
  userLocation?: { latitude: number; longitude: number } | null;
  onClear: () => void;
}

/**
 * Membangun tautan OpenStreetMap (bukan Google Maps) untuk petunjuk arah atau lokasi titik kumpul.
 */
export function buildOpenStreetMapUrl(
  point: Pick<DropPointItem, 'latitude' | 'longitude'>,
  userLocation?: { latitude: number; longitude: number } | null,
): string {
  if (userLocation) {
    return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLocation.latitude}%2C${userLocation.longitude}%3B${point.latitude}%2C${point.longitude}`;
  }
  return `https://www.openstreetmap.org/?mlat=${point.latitude}&mlon=${point.longitude}#map=16/${point.latitude}/${point.longitude}`;
}

/**
 * Panel ringkasan & aksi lanjutan saat pengguna memilih titik kumpul di halaman direktori.
 */
export function SelectedDropPointBar({ point, userLocation, onClear }: SelectedDropPointBarProps) {
  const { user, role } = useMe();
  const typeLabel = DROP_POINT_TYPE_LABELS[point.type] || point.type;
  const osmUrl = buildOpenStreetMapUrl(point, userLocation);

  const canDepositAsConsumer = !user || role === 'consumer';
  const depositHref = user ? '/wardrobe' : '/login?next=%2Fwardrobe';
  const depositHelper = user
    ? 'Pilih pakaian di Lemari Anda lalu tekan Akhiri Masa Pakai untuk membuat kode serah-terima 6 digit ke lokasi ini.'
    : 'Masuk sebagai konsumen untuk memilih pakaian dari Lemari dan membuat kode serah-terima 6 digit ke titik kumpul ini.';

  return (
    <div
      role="region"
      aria-label="Ringkasan titik kumpul terpilih"
      data-testid="selected-drop-point-bar"
      className="p-5 sm:p-6 trce-glass-tan rounded-3xl border border-[#0F766E]/35 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5"
    >
      <div className="space-y-2 flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#0F766E]">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Titik Kumpul Terpilih</span>
          </span>
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#061716] text-[#FF7A4D]">
            {typeLabel}
          </span>
          {point.distance_km !== undefined && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#061716] trce-glass-subtle px-2.5 py-0.5 rounded-full">
              <Navigation className="w-3 h-3" aria-hidden="true" />
              {point.distance_km} km
            </span>
          )}
        </div>

        <h2 className="font-black text-[#061716] text-lg sm:text-xl tracking-tight leading-snug">
          {point.name}
        </h2>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#3D5451]">
          {point.address && (
            <span className="inline-flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {point.address}, {point.city}
              </span>
            </span>
          )}
          {point.opening_hours && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{point.opening_hours}</span>
            </span>
          )}
          {point.contact && (
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{point.contact}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {point.accepted_routes.map((r: RouteType) => (
            <span
              key={r}
              className="inline-block px-2.5 py-0.5 text-[11px] rounded-full bg-white/80 border border-[#0F766E]/25 text-[#061716] font-semibold"
            >
              {ROUTE_LABELS[r]?.badge || r}
            </span>
          ))}
        </div>

        {canDepositAsConsumer && (
          <p className="text-xs text-[#3D5451] leading-relaxed pt-0.5">{depositHelper}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        {canDepositAsConsumer && (
          <Link
            href={depositHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0B5B55] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors"
          >
            <span>Setor Pakaian ke Titik Ini</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}

        <a
          href={osmUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/85 hover:bg-white border border-[#0F766E]/35 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#061716] transition-colors"
        >
          <Navigation className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Buka Arah Peta</span>
          <ExternalLink className="w-3 h-3 text-[#3D5451]" aria-hidden="true" />
        </a>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClear}
          className="rounded-xl text-xs font-bold uppercase tracking-wider gap-1 h-[38px]"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tutup</span>
        </Button>
      </div>
    </div>
  );
}
