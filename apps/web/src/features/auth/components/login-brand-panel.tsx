'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Compass, MapPin, RefreshCw, ShieldCheck, Shirt } from 'lucide-react';

export interface LoginBrandPanelProps {
  isMorphing: boolean;
  badgeText?: string;
  heading?: string;
  subtitle?: string;
  footerText?: string;
  panelRef?: React.RefObject<HTMLElement | null>;
  alignRightDesktop?: boolean;
}

const PREVIEW_NAV_ITEMS = [
  { label: 'Lemari', icon: Shirt, active: true },
  { label: 'Listing Saya', icon: RefreshCw, active: false },
  { label: 'Jelajah', icon: Compass, active: false },
  { label: 'Titik Kumpul', icon: MapPin, active: false },
];

/**
 * Panel identitas brand di sisi kiri (desktop) & header ringkas (mobile).
 * Digunakan selaras oleh halaman Login dan Register.
 */
export function LoginBrandPanel({
  isMorphing,
  badgeText = 'Paspor Tekstil Sirkular',
  heading = 'Selamat datang kembali',
  subtitle = 'Masuk untuk mengelola Kartu Pakaian, QR hangtag, dan rute daur ulang Anda.',
  footerText = 'Autentikasi aman · Identitas pemilik terlindungi di kartu publik',
  panelRef,
  alignRightDesktop = false,
}: LoginBrandPanelProps) {
  return (
    <aside
      ref={panelRef}
      data-testid="login-brand-panel"
      data-morphing={isMorphing ? 'true' : 'false'}
      className={`relative z-20 trce-hero-bg text-white shrink-0 transition-[padding,width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        alignRightDesktop ? 'order-1 md:order-2' : 'order-1 md:order-1'
      } ${
        isMorphing
          ? 'px-4 py-2.5 md:w-64 md:min-h-screen md:p-5 md:flex md:flex-col md:justify-between'
          : 'px-4 py-2.5 sm:px-6 sm:py-4 md:w-[44%] lg:w-[42%] md:min-h-screen md:p-10 lg:p-12 md:flex md:flex-col md:justify-between'
      }`}
    >
      <div className="space-y-3 md:space-y-8">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="Beranda Trce"
            className="inline-flex items-center gap-2.5 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#FF7A4D] rounded-xl group"
          >
            <Image
              src="/trce-logo-v2.png"
              alt="Logo Trce"
              width={48}
              height={39}
              className="h-8 md:h-10 w-auto object-contain invert transition-transform duration-300 group-hover:scale-105"
              priority
              unoptimized
            />
            <span className="text-sm font-bold tracking-wider uppercase text-white">Trce</span>
          </Link>

          {!isMorphing && (
            <Link
              href="/"
              data-testid="back-link"
              aria-label="Kembali ke Beranda"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 px-3 py-1.5 text-xs font-bold tracking-wider uppercase text-[#E3F3F0] transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#FF7A4D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Beranda</span>
            </Link>
          )}
        </div>

        <div
          data-brand-copy="true"
          className={`transition-all duration-300 ${
            isMorphing ? 'hidden md:hidden' : 'block space-y-1 md:space-y-3'
          }`}
        >
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold tracking-wider uppercase text-[#FF7A4D]">
            {badgeText}
          </span>
          <h1 className="text-xl sm:text-2xl md:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white">
            {heading}
          </h1>
          <p className="text-xs sm:text-sm md:text-base text-[#D7EAE6] leading-snug md:leading-relaxed max-w-md">
            {subtitle}
          </p>
        </div>

        {isMorphing && (
          <div className="space-y-4 md:pt-4">
            <nav aria-label="Menu dashboard" className="hidden md:flex flex-col gap-1.5">
              {PREVIEW_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider ${
                      item.active ? 'bg-[#0F766E] text-white' : 'text-[#E3F3F0]/80'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {!isMorphing && (
        <div className="hidden md:flex items-center gap-2.5 pt-6 border-t border-white/15 text-xs text-[#D7EAE6]">
          <ShieldCheck className="h-4 w-4 text-[#FF7A4D] shrink-0" aria-hidden="true" />
          <span>{footerText}</span>
        </div>
      )}
    </aside>
  );
}
