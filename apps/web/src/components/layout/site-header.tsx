'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from '@/lib/use-session';
import { useMe } from '@/lib/use-me';
import { ROLE_HOME, getPublicNavItems, getRolePortalLabel } from '@/lib/roles';
import { SiteHeaderNav } from '@/components/layout/site-header-nav';
import { SiteHeaderActions } from '@/components/layout/site-header-actions';
import { SiteHeaderMobileMenu } from '@/components/layout/site-header-mobile-menu';
import { SiteHeaderSearch } from '@/components/layout/site-header-search';
import { useAutoHideHeader } from '@/components/layout/use-auto-hide-header';

export interface SiteHeaderProps {
  variant?: 'dark' | 'light';
  showSearch?: boolean;
}

/**
 * SiteHeader bergaya editorial Adidas (promo strip atas, baris utilitas kanan,
 * logo di kiri, menu kapital tebal di tengah, pencarian + akun di kanan tanpa keranjang)
 * dengan auto-hide saat scroll turun & hover-reveal di tepi atas layar.
 */
export function SiteHeader({ variant = 'light', showSearch = true }: SiteHeaderProps) {
  const { session, isLoading: isSessionLoading } = useSession();
  const { user, isLoading: isUserLoading } = useMe();
  const [isOpen, setIsOpen] = React.useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = React.useState(false);

  const {
    isHeaderVisible,
    isScrolled,
    handleTopTriggerEnter,
    handleHeaderMouseEnter,
    handleHeaderMouseLeave,
    handleHeaderFocusCapture,
    handleHeaderBlurCapture,
  } = useAutoHideHeader({ isPinnedOpen: isOpen || isMobileSearchOpen });

  const isAuthLoading = isSessionLoading || (Boolean(session) && isUserLoading);
  const isAuthenticated = Boolean(session && user);
  const isDark = variant === 'dark';

  const roleHome = user?.role ? ROLE_HOME[user.role] : '/wardrobe';
  const roleLabel = getRolePortalLabel(isAuthenticated ? user?.role : null);
  const navItems = getPublicNavItems(isAuthenticated ? user?.role : null);

  const toggleMenu = () => setIsOpen((prev) => !prev);

  return (
    <>
      {/* Zona pancingan hover di tepi atas layar saat navbar tersembunyi */}
      <div
        aria-hidden="true"
        data-testid="header-hover-trigger"
        onMouseEnter={handleTopTriggerEnter}
        className={`fixed top-0 left-0 right-0 h-7 z-50 ${
          isHeaderVisible ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      />

      {/* Top Space Cadet Promo Strip */}
      <div className="w-full trce-hero-bg text-[#FAF6EF] text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase border-b border-[#0F766E]/30 relative z-30">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 py-2.5 text-center truncate">
          Sistem Kartu Pakaian Digital &amp; Daur Ulang Tekstil Indonesia · Gratis Paspor QR
        </div>
      </div>

      {/* Main Sticky Glass Header */}
      <header
        data-header-visible={isHeaderVisible ? 'true' : 'false'}
        onMouseEnter={handleHeaderMouseEnter}
        onMouseLeave={handleHeaderMouseLeave}
        onFocusCapture={handleHeaderFocusCapture}
        onBlurCapture={handleHeaderBlurCapture}
        className={`sticky top-0 z-40 w-full transition-transform duration-200 ease-out will-change-transform ${
          isHeaderVisible
            ? 'translate-y-0 pointer-events-auto'
            : '-translate-y-full pointer-events-none'
        } ${isScrolled && isHeaderVisible ? 'shadow-md shadow-[#061716]/10' : ''} ${
          isDark ? 'trce-glass-header-dark text-white' : 'trce-glass-header text-[#061716]'
        }`}
      >
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-12 w-full">
          {/* Primary Row: Left Logo · Center Bold Nav · Right Search & Account */}
          <div className="flex items-center justify-between gap-4 h-16 md:h-20">
            {/* Left: Brand Logo Trce (ikon saja tanpa teks TRCE di samping) */}
            <div className="flex items-center shrink-0">
              <Link
                href="/"
                className="flex items-center focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-xl group"
                aria-label="Beranda Trce"
              >
                <div className="h-10 sm:h-12 flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                  <Image
                    src="/trce-logo-v2.png"
                    alt="Logo Trce"
                    width={62}
                    height={50}
                    className={`h-10 sm:h-12 w-auto object-contain ${isDark ? 'invert' : ''}`}
                    priority
                    unoptimized
                  />
                </div>
              </Link>
            </div>

            {/* Center: Bold Uppercase Navigation with Adidas Bottom Bar Indicator */}
            <div className="hidden md:flex items-center justify-center flex-1 h-full">
              <SiteHeaderNav isDark={isDark} navItems={navItems} />
            </div>

            {/* Right: Search & Account Actions (Zero Cart) */}
            <div className="flex items-center justify-end shrink-0">
              <SiteHeaderActions
                isDark={isDark}
                isAuthLoading={isAuthLoading}
                isAuthenticated={isAuthenticated}
                user={user}
                roleHome={roleHome}
                roleLabel={roleLabel}
                isOpen={isOpen}
                showSearch={showSearch}
                isMobileSearchOpen={isMobileSearchOpen}
                onToggleMobileSearch={() => setIsMobileSearchOpen((prev) => !prev)}
                onToggleMenu={toggleMenu}
              />
            </div>
          </div>

          {showSearch && isMobileSearchOpen && (
            <div className="lg:hidden pb-3 pt-1">
              <SiteHeaderSearch
                isDark={isDark}
                variant="mobile"
                onNavigate={() => setIsMobileSearchOpen(false)}
              />
            </div>
          )}
        </div>
      </header>

      {/* Mobile Menu Overlay di luar <header> agar transform tidak mengganggu position: fixed */}
      <SiteHeaderMobileMenu
        isOpen={isOpen}
        isDark={isDark}
        navItems={navItems}
        isAuthenticated={isAuthenticated}
        roleHome={roleHome}
        roleLabel={roleLabel}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
