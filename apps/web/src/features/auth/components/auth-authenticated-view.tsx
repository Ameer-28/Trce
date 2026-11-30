'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, LogOut, UserCheck } from 'lucide-react';
import type { UserProfile } from '@/lib/use-me';
import { getSafeRedirect } from '@/lib/roles';
import { RoleBadge } from '@/components/common/role-badge';
import { SkipLink } from '@/components/layout/skip-link';
import { LoginBrandPanel } from './login-brand-panel';

export interface AuthAuthenticatedViewProps {
  user: UserProfile;
  redirectTarget?: string | null;
  signingOut: boolean;
  onSignOut: () => void;
}

/**
 * Shared split-panel view shown when an authenticated user visits /login or /register.
 */
export function AuthAuthenticatedView({
  user,
  redirectTarget,
  signingOut,
  onSignOut,
}: AuthAuthenticatedViewProps) {
  const destination = getSafeRedirect(user.role, redirectTarget);
  const destinationLabel =
    user.role === 'collector'
      ? 'Panel Petugas'
      : user.role === 'admin'
        ? 'Panel Admin'
        : 'Lemari Pakaian';

  return (
    <div className="min-h-screen trce-page-bg flex flex-col md:flex-row text-[#061716]">
      <SkipLink />
      <LoginBrandPanel isMorphing={false} />
      <main
        id="main-content"
        className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8 md:p-12"
      >
        <div className="w-full max-w-md trce-glass rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#061716] text-[#FF7A4D] shrink-0">
              <UserCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-widest uppercase text-[#3D5451]">
                SESI TEROTENTIKASI
              </div>
              <h2 className="text-2xl font-black text-[#061716] tracking-tight uppercase mt-0.5">
                Anda Sudah Masuk
              </h2>
            </div>
          </div>

          <p className="text-sm text-[#3D5451] leading-relaxed">
            Masuk sebagai <strong className="text-[#061716] font-bold">{user.display_name}</strong>{' '}
            <span className="inline-block align-middle ml-1">
              <RoleBadge role={user.role} size="sm" />
            </span>
          </p>

          <div className="space-y-3 pt-1">
            <Link
              href={destination}
              className="w-full inline-flex justify-center items-center gap-2 py-3.5 px-6 rounded-2xl text-xs font-bold tracking-widest uppercase text-white bg-[#0F766E] hover:bg-[#0B5B55] transition-colors focus-visible:ring-2 focus-visible:ring-[#0F766E] focus:outline-hidden"
            >
              <span>Lanjut ke {destinationLabel}</span>
              <ArrowRight className="h-4 w-4 text-[#E3F3F0]" aria-hidden="true" />
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={onSignOut}
              className="w-full inline-flex justify-center items-center gap-2 py-3 px-6 rounded-2xl text-xs font-bold tracking-wider uppercase text-red-700 trce-glass-subtle hover:bg-red-50/80 transition-all cursor-pointer disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-[#0F766E] focus:outline-hidden"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{signingOut ? 'Sedang keluar...' : 'Keluar'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
