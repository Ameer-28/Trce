'use client';

import * as React from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface PassportGalleryProps {
  publicCode: string;
  garmentName: string;
  categoryLabel: string;
  mainPhotoUrl: string;
  labelPhotoUrl?: string | null;
}

type GallerySlide =
  | { id: 'main' | 'label'; kind: 'photo'; src: string; label: string; alt: string }
  | { id: 'qr'; kind: 'qr'; label: string };

/**
 * Galeri media bergaya PUMA PDP dengan strip thumbnail vertikal di kiri,
 * panggung gambar studio utama, tombol navigasi, serta kartu QR paspor digital.
 */
export function PassportGallery({
  publicCode,
  garmentName,
  categoryLabel,
  mainPhotoUrl,
  labelPhotoUrl,
}: PassportGalleryProps) {
  const slides: GallerySlide[] = React.useMemo(() => {
    const items: GallerySlide[] = [
      {
        id: 'main',
        kind: 'photo',
        src: mainPhotoUrl,
        label: 'Foto Pakaian',
        alt: `Foto ${garmentName} — ${categoryLabel}`,
      },
    ];

    if (labelPhotoUrl) {
      items.push({
        id: 'label',
        kind: 'photo',
        src: labelPhotoUrl,
        label: 'Label Serat',
        alt: `Foto label komposisi serat ${garmentName}`,
      });
    }

    items.push({
      id: 'qr',
      kind: 'qr',
      label: 'QR Paspor',
    });

    return items;
  }, [garmentName, categoryLabel, mainPhotoUrl, labelPhotoUrl]);

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [passportUrl, setPassportUrl] = React.useState(`https://trce.id/g/${publicCode}`);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setPassportUrl(`${window.location.origin}/g/${publicCode}`);
    }
  }, [publicCode]);

  const qrFallbackSlide: GallerySlide = { id: 'qr', kind: 'qr', label: 'QR Paspor' };
  const currentSlide: GallerySlide = slides[activeIndex] ?? slides[0] ?? qrFallbackSlide;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="flex flex-col-reverse sm:flex-row gap-3">
      {/* Rail Thumbnail ala PUMA (kiri di desktop/tablet, bawah di mobile) */}
      <div
        role="group"
        aria-label="Pilih tampilan galeri paspor"
        className="flex sm:flex-col gap-2.5 sm:w-20 shrink-0 overflow-x-auto pb-1 sm:pb-0"
      >
        {slides.map((slide, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Tampilkan ${slide.label}`}
              aria-pressed={isSelected}
              className={`relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl overflow-hidden transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                isSelected
                  ? 'border-2 border-[#0F766E] ring-2 ring-[#0F766E]/40'
                  : 'trce-glass-subtle hover:border-[#0F766E]/45'
              }`}
            >
              {slide.kind === 'photo' ? (
                <Image
                  src={slide.src}
                  alt={slide.label}
                  fill
                  sizes="80px"
                  unoptimized={slide.src.startsWith('http')}
                  className="object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1 trce-glass text-[#061716] p-1">
                  <QrCode className="w-5 h-5" aria-hidden="true" />
                  <span className="text-[9px] font-bold uppercase tracking-wider">QR Code</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Panggung Utama Studio Pakaian (Glass Frame) */}
      <div className="relative flex-1 aspect-square rounded-3xl trce-glass overflow-hidden">
        {currentSlide.kind === 'photo' ? (
          <Image
            src={currentSlide.src}
            alt={currentSlide.alt}
            fill
            priority={currentSlide.id === 'main'}
            sizes="(max-width: 1023px) 100vw, 55vw"
            unoptimized={currentSlide.src.startsWith('http')}
            className="object-cover object-center"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 sm:p-10 bg-white/55 backdrop-blur-md text-center space-y-4">
            <div className="bg-white p-5 rounded-3xl border border-[#061716]/25 shadow-lg">
              <QRCodeSVG
                value={passportUrl}
                size={200}
                level="M"
                bgColor="#ffffff"
                fgColor="#061716"
                role="img"
                aria-label={`Kode QR Paspor Digital ${publicCode}`}
              />
            </div>
            <div className="space-y-1">
              <p className="font-mono text-sm font-bold tracking-widest uppercase text-[#061716]">
                {publicCode}
              </p>
              <p className="text-xs text-[#3D5451] max-w-xs">
                Pindai QR ini untuk membuka paspor pakaian digital anonim langsung di peramban.
              </p>
            </div>
          </div>
        )}

        {/* Indikator Posisi Galeri */}
        <span className="absolute top-3 left-3 z-10 rounded-full bg-white/85 backdrop-blur-md border border-white/70 px-3 py-1 text-[11px] font-mono font-bold text-[#061716] shadow-xs">
          {`${activeIndex + 1} / ${slides.length}`}
        </span>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Foto sebelumnya"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-2xl trce-glass hover:border-[#0F766E]/50 text-[#061716] flex items-center justify-center transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Foto berikutnya"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-2xl trce-glass hover:border-[#0F766E]/50 text-[#061716] flex items-center justify-center transition-all cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
