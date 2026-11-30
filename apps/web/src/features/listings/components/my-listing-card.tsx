'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeftRight,
  Check,
  CheckCircle,
  Clock,
  HeartHandshake,
  Loader2,
  MapPin,
  QrCode,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  type GarmentCategory,
  type ListingStatus,
  type ListingType,
} from '@trce/shared';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { resolveGarmentPhoto } from '@/lib/garment-photos';
import { resolveRoleScopedHref } from '@/lib/roles';

export interface MyListingRequestItem {
  id: string;
  listing_id: string;
  requester_id: string;
  message: string | null;
  status: string;
  created_at: string;
  requester: {
    id: string;
    display_name: string;
    city: string | null;
  };
}

export interface MyListingItem {
  id: string;
  garment_id: string;
  type: ListingType;
  description: string | null;
  city: string;
  status: ListingStatus;
  created_at: string;
  garment: {
    public_code: string;
    name: string;
    category: GarmentCategory;
    photo_url?: string | null;
  };
  requests: MyListingRequestItem[];
}

interface MyListingCardProps {
  listing: MyListingItem;
  busyKey: string | null;
  onRespond: (requestId: string, action: 'accept' | 'decline') => void;
  onCancelListing: (listingId: string) => void;
}

const LISTING_STATUS_CONFIG: Record<
  ListingStatus,
  {
    label: string;
    variant: 'default' | 'secondary' | 'warning' | 'success';
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  open: { label: 'Terbuka', variant: 'success', Icon: Tag },
  reserved: { label: 'Direservasi', variant: 'warning', Icon: Clock },
  completed: { label: 'Selesai', variant: 'default', Icon: CheckCircle },
  cancelled: { label: 'Dibatalkan', variant: 'secondary', Icon: XCircle },
};

const REQUEST_STATUS_LABELS: Record<string, string> = {
  pending: 'Menunggu',
  accepted: 'Disetujui',
  declined: 'Ditolak',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function MyListingCard({
  listing,
  busyKey,
  onRespond,
  onCancelListing,
}: MyListingCardProps) {
  const pathname = usePathname();
  const statusInfo = LISTING_STATUS_CONFIG[listing.status] ?? {
    label: listing.status,
    variant: 'secondary' as const,
    Icon: Tag,
  };
  const StatusIcon = statusInfo.Icon;
  const photoSrc = resolveGarmentPhoto(
    listing.garment.public_code,
    listing.garment.category,
    listing.garment.photo_url,
  );
  const categoryLabel = CATEGORY_LABELS[listing.garment.category] ?? listing.garment.category;
  const passportHref = resolveRoleScopedHref({ pathname }, 'garment', listing.garment.public_code);
  const isCancelling = busyKey === `cancel:${listing.id}`;

  return (
    <Card data-testid="my-listing-card" className="rounded-3xl overflow-hidden trce-glass">
      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr]">
        <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[190px] w-full bg-white/60 overflow-hidden">
          <Image
            src={photoSrc}
            alt={`Foto ${listing.garment.name} — ${categoryLabel}`}
            fill
            sizes="(max-width: 767px) 100vw, 200px"
            unoptimized={photoSrc.startsWith('http')}
            className="object-cover object-center"
          />
          <span className="absolute top-3 left-3 z-10 rounded-full bg-[#061716]/90 px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#FF7A4D]">
            {listing.garment.public_code}
          </span>
        </div>

        <div className="flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-black tracking-tight text-[#061716]">
                  {listing.garment.name}
                </h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#3D5451]">
                  <span className="inline-flex items-center gap-1">
                    {listing.type === 'swap' ? (
                      <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <HeartHandshake className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {listing.type === 'swap' ? 'Tukar' : 'Donasi'}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    {listing.city}
                  </span>
                </p>
              </div>

              <Badge variant={statusInfo.variant} className="gap-1 rounded-full text-xs">
                <StatusIcon className="w-3 h-3" aria-hidden="true" />
                {statusInfo.label}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-3 pb-3 text-xs">
            {listing.description && (
              <p className="text-[#3D5451] leading-relaxed">{listing.description}</p>
            )}

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
                Permintaan Masuk ({listing.requests.length})
              </div>
              {listing.requests.length === 0 ? (
                <p className="rounded-2xl bg-white/60 px-3 py-2.5 text-[#3D5451]">
                  Belum ada permintaan masuk untuk listing ini.
                </p>
              ) : (
                <ul className="space-y-2">
                  {listing.requests.map((req) => {
                    const isAccepting = busyKey === `accept:${req.id}`;
                    const isDeclining = busyKey === `decline:${req.id}`;
                    const isBusy = Boolean(busyKey);

                    return (
                      <li
                        key={req.id}
                        className="rounded-2xl border border-[#0F766E]/15 bg-white/75 p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-[#061716]">
                              {req.requester.display_name}
                            </span>
                            {req.requester.city && (
                              <span className="text-[#3D5451]"> • {req.requester.city}</span>
                            )}
                          </div>
                          <Badge variant="outline" className="rounded-full text-[11px]">
                            {REQUEST_STATUS_LABELS[req.status] ?? req.status}
                          </Badge>
                        </div>

                        {req.message && (
                          <p className="italic text-[#061716]">&quot;{req.message}&quot;</p>
                        )}

                        {listing.status === 'open' && req.status === 'pending' && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => onRespond(req.id, 'accept')}
                              className="rounded-full bg-[#0F766E] hover:bg-[#0B5B55] text-white text-xs gap-1"
                            >
                              {isAccepting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>Terima</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => onRespond(req.id, 'decline')}
                              className="rounded-full text-xs gap-1"
                            >
                              {isDeclining ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>Tolak</span>
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </CardContent>

          <CardFooter className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#0F766E]/10">
            <Link
              href={passportHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-md px-1 py-1"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lihat Paspor</span>
            </Link>

            {listing.status === 'open' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={Boolean(busyKey)}
                onClick={() => onCancelListing(listing.id)}
                className="rounded-full text-xs text-red-700 border-red-200 hover:bg-red-50 gap-1.5"
              >
                {isCancelling ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Batalkan Listing</span>
              </Button>
            )}
          </CardFooter>
        </div>
      </div>
    </Card>
  );
}
