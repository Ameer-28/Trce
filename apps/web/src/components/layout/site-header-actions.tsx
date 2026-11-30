'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search, User } from 'lucide-react';
import type { UserProfile } from '@/lib/use-me';
import { AccountMenu } from '@/components/layout/account-menu';
import { SiteHeaderSearch } from '@/components/layout/site-header-search';
import { StaggeredHamburgerButton } from '@/components/layout/staggered-hamburger-button';

export interface SiteHeaderActionsProps {
  isDark: boolean;
  isAuthLoading: boolean;
  isAuthenticated: boolean;
  user: UserProfile | null;
  roleHome: string;
  roleLabel: string;
  isOpen: boolean;
  showSearch?: boolean;
  isMobileSearchOpen?: boolean;
  onToggleMobileSearch?: () => void;
  onToggleMenu: () => void;
}

/**
 * Aksi kanan header ala Adidas: kolom pencarian cepat, ikon akun/masuk & CTA peran (tanpa keranjang).
 */
export function SiteHeaderActions({
  isDark,
  isAuthLoading,
  isAuthenticated,
  user,
  roleHome,
  roleLabel,
  isOpen,
  showSearch = true,
  isMobileSearchOpen = false,
  onToggleMobileSearch,
  onToggleMenu,
}: SiteHeaderActionsProps) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3.5">
      {showSearch && <SiteHeaderSearch isDark={isDark} />}

      {showSearch && onToggleMobileSearch && (
        <button
          type="button"
          onClick={onToggleMobileSearch}
          aria-label={isMobileSearchOpen ? 'Tutup kolom pencarian' : 'Buka kolom pencarian'}
          aria-expanded={isMobileSearchOpen}
          className={`lg:hidden flex items-center justify-center rounded-xl p-2 transition-colors focus:outline-hidden focus-visible:ring-2 ${
            isDark
              ? 'text-white hover:text-[#FF7A4D] focus-visible:ring-[#FF7A4D]'
              : 'text-[#061716] hover:text-[#0F766E] focus-visible:ring-[#0F766E]'
          }`}
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      {isAuthLoading ? (
        <div
          role="status"
          className={`h-9 w-24 rounded-xl animate-pulse ${isDark ? 'bg-white/15' : 'bg-[#0F766E]/20'}`}
          aria-label="Memuat status akun..."
        />
      ) : isAuthenticated && user ? (
        <div className="flex items-center gap-3">
          <Link
            href={roleHome}
            className={`hidden md:inline-flex items-center justify-center rounded-xl px-4 lg:px-5 py-2.5 text-xs font-extrabold tracking-widest uppercase transition-colors focus-visible:ring-2 focus:outline-hidden shadow-xs ${
              isDark
                ? 'bg-[#FF7A4D] text-[#061716] hover:bg-[#FF8E68] focus-visible:ring-[#FF7A4D]'
                : 'bg-[#0F766E] text-white hover:bg-[#0B5B55] focus-visible:ring-[#0F766E]'
            }`}
          >
            <span>{roleLabel}</span>
          </Link>
          <AccountMenu user={user} currentArea="public" />
        </div>
      ) : (
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/login"
            className={`inline-flex items-center gap-1.5 rounded-xl text-xs font-bold tracking-widest uppercase px-3 py-2.5 transition-colors focus-visible:ring-2 focus:outline-hidden ${
              isDark
                ? 'text-white/90 hover:text-[#FF7A4D] focus-visible:ring-[#FF7A4D]'
                : 'text-[#061716] hover:text-[#0F766E] focus-visible:ring-[#0F766E]'
            }`}
          >
            <User className="h-4 w-4 stroke-[2]" aria-hidden="true" />
            <span>Masuk</span>
          </Link>
          <Link
            href="/register"
            className={`hidden sm:inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-xs font-extrabold tracking-widest uppercase transition-colors focus-visible:ring-2 focus:outline-hidden shadow-xs ${
              isDark
                ? 'bg-[#FF7A4D] text-[#061716] hover:bg-[#FF8E68] focus-visible:ring-[#FF7A4D]'
                : 'bg-[#FF7A4D] text-[#061716] hover:bg-[#F26434] focus-visible:ring-[#061716]'
            }`}
          >
            Daftar
          </Link>
        </div>
      )}

      <StaggeredHamburgerButton
        isOpen={isOpen}
        isDark={isDark}
        onClick={onToggleMenu}
        ariaLabel="Toggle menu"
        className="md:hidden"
      />
    </div>
  );
}
