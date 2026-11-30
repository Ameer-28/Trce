'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  FIBER_CLASS_LABELS,
  GARMENT_STATUS_LABELS,
  ROUTE_LABELS,
  type FiberClass,
  type GarmentCategory,
  type GarmentCondition,
  type GarmentStatus,
  type RouteRecommendation,
} from '@trce/shared';
import {
  CheckCircle,
  Compass,
  Layers,
  Pencil,
  QrCode,
  RefreshCw,
  Sparkles,
  Tag,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { resolveGarmentPhoto } from '@/lib/garment-photos';

export interface GarmentCardItem {
  id: string;
  public_code: string;
  name: string;
  category: GarmentCategory;
  condition: GarmentCondition;
  fiber_class: FiberClass;
  status: GarmentStatus;
  verified_at: string | null;
  photo_url?: string | null;
  recommendation?: RouteRecommendation;
}

interface GarmentCardProps {
  garment: GarmentCardItem;
  onOpenQr: (garment: GarmentCardItem) => void;
  onEdit?: (garment: GarmentCardItem) => void;
  onOpenListing?: (garment: GarmentCardItem) => void;
}

export function GarmentCard({ garment, onOpenQr, onEdit, onOpenListing }: GarmentCardProps) {
  const fiberInfo = FIBER_CLASS_LABELS[garment.fiber_class] || {
    title: garment.fiber_class,
  };
  const routeInfo = garment.recommendation ? ROUTE_LABELS[garment.recommendation.route] : null;
  const categoryLabel = CATEGORY_LABELS[garment.category] || garment.category;
  const photoSrc = resolveGarmentPhoto(garment.public_code, garment.category, garment.photo_url);
  const passportHref = `/wardrobe/g/${garment.public_code}`;
  const canEndOfLife = garment.status === 'active' || garment.status === 'listed';

  return (
    <Card
      data-testid="garment-card"
      className="group rounded-3xl transition-all flex flex-col justify-between overflow-hidden hover:-translate-y-0.5 hover:border-[#0F766E]/35"
    >
      <Link
        href={passportHref}
        aria-label={`Buka paspor publik ${garment.name}`}
        className="block focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E]"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/50">
          <Image
            src={photoSrc}
            alt={`Foto ${garment.name} — ${categoryLabel}`}
            fill
            sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
            unoptimized={photoSrc.startsWith('http')}
            className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          <span className="absolute top-3 left-3 z-10 inline-block text-[11px] font-mono font-bold tracking-wider text-[#FF7A4D] bg-[#061716]/90 backdrop-blur-xs px-3 py-1 rounded-full shadow-xs">
            {garment.public_code}
          </span>
        </div>

        <CardHeader className="pt-4 pb-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-black text-base text-[#061716] tracking-tight line-clamp-1 group-hover:text-[#0F766E] transition-colors">
              {garment.name}
            </h3>

            <Badge variant="secondary" className="rounded-full text-xs shrink-0 capitalize">
              <Tag className="w-3 h-3" />
              {categoryLabel}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pb-3">
          <div className="flex flex-wrap gap-1.5 items-center">
            <Badge variant="outline" className="rounded-full text-xs">
              {CONDITION_LABELS[garment.condition] || garment.condition}
            </Badge>

            <Badge
              variant={
                garment.status === 'active'
                  ? 'success'
                  : garment.status === 'listed'
                    ? 'info'
                    : 'secondary'
              }
              className="rounded-full text-xs"
            >
              <CheckCircle className="w-3 h-3" />
              {GARMENT_STATUS_LABELS[garment.status] || garment.status}
            </Badge>

            {garment.verified_at && (
              <Badge variant="success" className="rounded-full text-xs">
                Terverifikasi
              </Badge>
            )}
          </div>

          <div className="p-3.5 rounded-2xl trce-glass-subtle text-xs">
            <div className="flex items-center gap-1.5 text-[#061716] font-semibold mb-0.5">
              <Layers className="w-3.5 h-3.5 text-[#061716]" />
              <span>{fiberInfo.title}</span>
            </div>
            {routeInfo && (
              <div className="flex items-center gap-1.5 text-[#3D5451] font-semibold mt-1">
                <Sparkles className="w-3.5 h-3.5 text-[#061716]" />
                <span>Rute: {routeInfo.badge}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Link>

      <CardFooter className="pt-3 border-t border-[#0F766E]/20 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 w-full">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenQr(garment)}
            className="gap-1 text-xs font-bold uppercase tracking-wider flex-1 rounded-xl"
          >
            <QrCode className="w-3.5 h-3.5 text-[#061716]" />
            QR
          </Button>

          {garment.condition === 'wearable' && garment.status === 'active' && onOpenListing && (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => onOpenListing(garment)}
              className="gap-1 text-xs font-bold uppercase tracking-wider flex-1 rounded-xl"
            >
              <RefreshCw className="w-3 h-3" />
              Pasang
            </Button>
          )}

          {onEdit && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onEdit(garment)}
              className="gap-1 text-xs font-bold uppercase tracking-wider flex-1 rounded-xl"
            >
              <Pencil className="w-3 h-3" />
              Edit
            </Button>
          )}
        </div>

        {canEndOfLife && (
          <Link
            href={`/wardrobe/${garment.id}/end-of-life`}
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className:
                'gap-1.5 w-full text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#061716] hover:text-white',
            })}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Akhiri Masa Pakai</span>
          </Link>
        )}
      </CardFooter>
    </Card>
  );
}
