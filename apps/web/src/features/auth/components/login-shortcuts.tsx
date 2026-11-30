'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Fingerprint, Loader2 } from 'lucide-react';

export interface LoginShortcutSectionProps {
  onGoogleClick: () => void;
  onBiometricClick?: () => void;
  isBusy: boolean;
  isGoogleLoading: boolean;
  isBiometricLoading?: boolean;
  dividerLabel?: string;
  googleLabel?: string;
  showMobileGoogleFallback?: boolean;
  footerPrompt?: string;
  footerLinkHref?: string;
  footerLinkLabel?: string;
  onFooterLinkClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * Tombol pintas tunggal per perangkat (Google / Biometrik) untuk Login & Register.
 */
export function LoginShortcutSection({
  onGoogleClick,
  onBiometricClick,
  isBusy,
  isGoogleLoading,
  isBiometricLoading = false,
  dividerLabel = 'Atau masuk cepat',
  googleLabel = 'Lanjut dengan Google',
  showMobileGoogleFallback = false,
  footerPrompt = 'Belum memiliki akun?',
  footerLinkHref = '/register',
  footerLinkLabel = 'Daftar sekarang',
  onFooterLinkClick,
}: LoginShortcutSectionProps) {
  return (
    <div className="space-y-3 pt-1">
      <div className="relative flex items-center py-1">
        <div className="flex-1 border-t border-[#0F766E]/20" />
        <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#3D5451]">
          {dividerLabel}
        </span>
        <div className="flex-1 border-t border-[#0F766E]/20" />
      </div>

      <button
        type="button"
        onClick={onGoogleClick}
        disabled={isBusy}
        data-testid="shortcut-google"
        className={`${
          showMobileGoogleFallback ? 'flex' : 'hidden md:flex'
        } w-full items-center justify-center gap-2.5 rounded-2xl trce-glass-subtle px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#061716] hover:border-[#0F766E]/45 transition-all focus-visible:ring-2 focus-visible:ring-[#0F766E] focus:outline-hidden disabled:opacity-60 cursor-pointer`}
      >
        {isGoogleLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Menghubungkan ke Google...</span>
          </>
        ) : (
          <>
            {/* Pengecualian desain token yang sah: Warna resmi Google Brand Identity (#4285F4, #34A853, #FBBC05, #EA4335) */}
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                fill="#EA4335"
              />
            </svg>
            <span>{googleLabel}</span>
          </>
        )}
      </button>

      {onBiometricClick && (
        <button
          type="button"
          onClick={onBiometricClick}
          disabled={isBusy}
          data-testid="shortcut-biometric"
          className="flex md:hidden w-full items-center justify-center gap-2.5 rounded-2xl trce-glass-subtle px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#061716] hover:border-[#0F766E]/45 transition-all focus-visible:ring-2 focus-visible:ring-[#0F766E] focus:outline-hidden disabled:opacity-60 cursor-pointer"
        >
          {isBiometricLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" aria-hidden="true" />
              <span>Memindai biometrik...</span>
            </>
          ) : (
            <>
              <Fingerprint className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <span>Masuk dengan Sidik Jari</span>
            </>
          )}
        </button>
      )}

      <p className="text-center text-xs text-[#3D5451]">
        {footerPrompt}{' '}
        <Link
          href={footerLinkHref}
          onClick={onFooterLinkClick}
          className="font-bold text-[#061716] underline underline-offset-4 hover:text-[#0F766E] transition-colors"
        >
          {footerLinkLabel}
        </Link>
      </p>
    </div>
  );
}

/**
 * Konten label tombol kirim berdasarkan fase (idle -> loading -> centang hijau sukses).
 */
export function SubmitButtonContent({
  phase,
  idleLabel = 'Masuk',
  loadingLabel = 'Memverifikasi...',
  successLabel = 'Berhasil masuk',
}: {
  phase: 'idle' | 'loading' | 'success';
  idleLabel?: string;
  loadingLabel?: string;
  successLabel?: string;
}) {
  if (phase === 'loading') {
    return (
      <>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>{loadingLabel}</span>
      </>
    );
  }
  if (phase === 'success') {
    return (
      <>
        <CheckCircle2 className="h-5 w-5 text-emerald-200" aria-hidden="true" />
        <span>{successLabel}</span>
      </>
    );
  }
  return <span>{idleLabel}</span>;
}
