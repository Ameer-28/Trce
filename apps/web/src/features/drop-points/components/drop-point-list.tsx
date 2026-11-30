'use client';

import React from 'react';
import {
  DROP_POINT_TYPE_LABELS,
  ROUTE_LABELS,
  type DropPointItem,
  type RouteType,
} from '@trce/shared';
import { MapPin, Clock, Phone, Navigation, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface DropPointListProps {
  items: DropPointItem[];
  selectedPointId?: string;
  onSelectPoint?: (point: DropPointItem) => void;
  className?: string;
}

export function DropPointList({
  items,
  selectedPointId,
  onSelectPoint,
  className = 'space-y-3',
}: DropPointListProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-14 px-4 rounded-3xl trce-glass border-dashed border-[#0F766E]/40">
        <MapPin className="w-10 h-10 text-[#0F766E] mx-auto mb-3" />
        <h4 className="font-black text-[#061716] text-base uppercase tracking-wide">
          Tidak ada titik kumpul yang ditemukan
        </h4>
        <p className="text-[#3D5451] text-sm mt-1.5 max-w-md mx-auto leading-relaxed">
          Coba pilih kota lain atau ubah filter pencarian untuk menemukan titik kumpul yang menerima
          pakaian Anda.
        </p>
      </div>
    );
  }

  return (
    <div
      className={className}
      role="region"
      aria-label="Daftar alternatif titik kumpul teks lengkap"
    >
      {items.map((item) => {
        const isSelected = item.id === selectedPointId;
        const typeLabel = DROP_POINT_TYPE_LABELS[item.type] || item.type;

        return (
          <Card
            key={item.id}
            className={`p-5 sm:p-6 rounded-3xl transition-all duration-150 ${
              isSelected
                ? 'trce-glass-tan ring-2 ring-[#061716]/50'
                : 'trce-glass hover:border-[#0F766E]/35'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#061716] text-[#FF7A4D]">
                    {typeLabel}
                  </span>
                  {item.distance_km !== undefined && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#061716] trce-glass-subtle px-2.5 py-0.5 rounded-full">
                      <Navigation className="w-3 h-3" />
                      {item.distance_km} km
                    </span>
                  )}
                  {item.is_verified ? (
                    <Badge
                      variant="outline"
                      className="rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#E3F3F0] text-[#061716] border-[#0F766E]/35"
                    >
                      Terverifikasi
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="rounded-full text-[10px] font-bold uppercase tracking-wider text-[#3D5451] border-[#0F766E]/35"
                    >
                      Data Sampel
                    </Badge>
                  )}
                </div>

                <h4 className="font-black text-[#061716] text-base sm:text-lg tracking-tight flex items-center gap-2">
                  {item.name}
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-[#061716] shrink-0" />}
                </h4>

                {item.address && (
                  <p className="text-[#3D5451] flex items-start gap-1.5 text-xs leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-[#3D5451] shrink-0 mt-0.5" />
                    <span>
                      {item.address}, {item.city}
                    </span>
                  </p>
                )}

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#3D5451] pt-0.5">
                  {item.opening_hours && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
                      <span>{item.opening_hours}</span>
                    </div>
                  )}
                  {item.contact && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#3D5451] shrink-0" />
                      <span>{item.contact}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#0F766E]/20">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451] mb-1.5">
                    Rute Yang Diterima:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.accepted_routes.map((r: RouteType) => (
                      <span
                        key={r}
                        className="inline-block px-2.5 py-0.5 text-[11px] rounded-full trce-glass-subtle text-[#061716] font-semibold"
                      >
                        {ROUTE_LABELS[r]?.badge || r}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {onSelectPoint && (
                <div className="sm:self-center shrink-0 pt-2 sm:pt-0">
                  <Button
                    size="sm"
                    variant={isSelected ? 'secondary' : 'default'}
                    onClick={() => onSelectPoint(item)}
                    className="w-full sm:w-auto rounded-xl text-xs font-bold uppercase tracking-wider px-4 h-9"
                    aria-label={`Pilih ${item.name}`}
                  >
                    {isSelected ? '✓ Terpilih' : 'Pilih Titik Ini'}
                  </Button>
                </div>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
