'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Check, CheckCircle, Copy, MapPin, MessageSquareText, Send } from 'lucide-react';
import { toast } from 'sonner';
import { resolveColorSwatch } from '@/lib/garment-photos';
import { useMe } from '@/lib/use-me';
import { ExchangeRequestModal } from '@/features/listings/components/exchange-request-modal';

export interface PassportActiveListing {
  id: string;
  type: 'swap' | 'donate';
  city: string;
  description?: string | null;
  status?: string;
}

interface PassportActionsProps {
  publicCode: string;
  garmentName?: string;
  color: string | null;
  size: string | null;
  categoryLabel: string;
  conditionLabel: string;
  statusLabel: string;
  activeListing?: PassportActiveListing | null;
}

/**
 * Blok varian warna, kisi spesifikasi ukuran/kondisi, dan tombol aksi
 * Ajukan Permintaan & Salin Tautan pada panel kanan paspor pakaian.
 */
export function PassportActions({
  publicCode,
  garmentName = 'Pakaian Trce',
  color,
  size,
  categoryLabel,
  conditionLabel,
  statusLabel,
  activeListing = null,
}: PassportActionsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useMe();
  const [isCopied, setIsCopied] = React.useState(false);
  const [isRequestOpen, setIsRequestOpen] = React.useState(false);

  const swatch = resolveColorSwatch(color);
  const displayColor = color || 'Netral';

  const handleCopyLink = async () => {
    const targetUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/g/${publicCode}`
        : `https://trce.id/g/${publicCode}`;

    try {
      await navigator.clipboard.writeText(targetUrl);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2200);
    } catch {
      setIsCopied(false);
    }
  };

  const handleRequestClick = () => {
    if (!user) {
      toast.error('Silakan masuk terlebih dahulu untuk mengajukan permintaan.');
      const nextPath = pathname || `/g/${publicCode}`;
      router.push(`/login?next=${encodeURIComponent(nextPath)}`);
      return;
    }

    if (!activeListing || activeListing.status === 'reserved') {
      toast.info(
        activeListing?.status === 'reserved'
          ? 'Pakaian ini sedang dalam proses reservasi pertukaran.'
          : 'Pakaian ini sedang tidak dibuka untuk pertukaran atau donasi.',
      );
      return;
    }

    setIsRequestOpen(true);
  };

  const isReservedListing = activeListing?.status === 'reserved';

  return (
    <div className="space-y-6">
      <div className="space-y-2.5 pt-4 border-t border-[#0F766E]/20">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-[#061716]">Warna</span>
          <span className="text-[#3D5451] font-medium">{displayColor}</span>
        </div>

        <div className="inline-flex items-center gap-2.5 p-1.5 pr-3.5 rounded-2xl trce-glass-subtle border border-[#061716]/30">
          <span
            aria-hidden="true"
            className={`w-7 h-7 rounded-xl shrink-0 ${swatch.isLight ? 'border border-[#0F766E]/35' : ''}`}
            style={{ backgroundColor: swatch.hex }}
          />
          <span className="text-xs font-semibold text-[#061716]">{displayColor}</span>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-[#061716]">
            Spesifikasi Ukuran &amp; Kondisi
          </span>
          <span className="text-[#3D5451] font-medium">Terdaftar</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl trce-glass-subtle border border-[#061716]/30 px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3D5451]">
              Ukuran
            </span>
            <span className="mt-0.5 block text-sm font-extrabold text-[#061716]">
              {size || 'Standar'}
            </span>
          </div>

          <div className="rounded-2xl trce-glass-subtle px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3D5451]">
              Kategori
            </span>
            <span className="mt-0.5 block text-sm font-bold text-[#061716] truncate">
              {categoryLabel}
            </span>
          </div>

          <div className="rounded-2xl trce-glass-subtle px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3D5451]">
              Kondisi Fisik
            </span>
            <span className="mt-0.5 block text-sm font-bold text-[#061716] truncate">
              {conditionLabel}
            </span>
          </div>

          <div className="min-w-0 rounded-2xl trce-glass-subtle px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3D5451]">
              Status Kartu
            </span>
            <span className="mt-0.5 flex items-start gap-1.5 text-xs sm:text-sm font-bold text-[#061716] leading-snug">
              <CheckCircle
                className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#061716]"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">{statusLabel}</span>
            </span>
          </div>
        </div>
      </div>

      {activeListing && (
        <div
          data-testid="passport-listing-note"
          className="rounded-2xl trce-glass-tan p-4 space-y-2 border border-[#0F766E]/25"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#061716]">
              <MessageSquareText className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
              {activeListing.type === 'swap' ? 'Tersedia untuk Tukar' : 'Tersedia untuk Donasi'}
            </span>
            <span className="inline-flex items-center gap-1 text-[#3D5451] font-semibold">
              <MapPin className="w-3 h-3 text-[#0F766E]" aria-hidden="true" />
              {activeListing.city}
            </span>
          </div>
          {activeListing.description ? (
            <div className="space-y-0.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3D5451]">
                Catatan / Keinginan Pertukaran
              </span>
              <p className="text-xs sm:text-sm font-medium text-[#061716] leading-relaxed">
                {activeListing.description}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#3D5451]">
              Pemilik membuka pakaian ini untuk{' '}
              {activeListing.type === 'swap' ? 'pertukaran' : 'donasi'} komunitas.
            </p>
          )}
        </div>
      )}

      <div className="space-y-2.5 pt-2">
        <button
          type="button"
          onClick={handleRequestClick}
          className="w-full min-h-[50px] rounded-2xl bg-[#0F766E] hover:bg-[#0B5B55] text-white px-5 text-xs sm:text-[13px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
        >
          <Send className="w-4 h-4 shrink-0 text-[#E3F3F0]" aria-hidden="true" />
          <span>{isReservedListing ? 'Sedang Direservasi' : 'Ajukan Permintaan'}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="w-full min-h-[50px] rounded-2xl trce-glass-subtle hover:border-[#0F766E]/45 text-[#061716] px-4 text-xs sm:text-[13px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
        >
          {isCopied ? (
            <>
              <Check className="w-4 h-4 text-[#061716] shrink-0" aria-hidden="true" />
              <span>Tautan Disalin</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Salin Tautan</span>
            </>
          )}
        </button>
      </div>

      {activeListing && (
        <ExchangeRequestModal
          isOpen={isRequestOpen}
          onClose={() => setIsRequestOpen(false)}
          listingId={activeListing.id}
          garmentName={garmentName}
          listingType={activeListing.type}
          ownerName="Pemilik Pakaian"
        />
      )}
    </div>
  );
}
