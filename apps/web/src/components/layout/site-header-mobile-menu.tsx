'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { SiteHeaderSearch } from '@/components/layout/site-header-search';
import { StaggeredHamburgerButton } from '@/components/layout/staggered-hamburger-button';
import { useStaggeredMenu } from '@/components/layout/use-staggered-menu';

export interface SiteHeaderMobileMenuProps {
  isOpen: boolean;
  isDark: boolean;
  navItems: { href: string; label: string }[];
  isAuthenticated: boolean;
  roleHome: string;
  roleLabel: string;
  onClose: () => void;
}

const PRELAYER_CLASSES = ['bg-[#061716]', 'bg-[#0F766E]'] as const;

const MENU_THEME = {
  dark: {
    panel: 'trce-hero-bg text-white',
    border: 'border-white/15',
    logo: 'invert',
    activeLink: 'text-[#FF7A4D]',
    link: 'text-white hover:text-[#FF7A4D]',
    indexNum: 'text-[#FF7A4D]',
    muted: 'text-white/75',
    primaryCta: 'rounded-2xl bg-[#FF7A4D] text-[#061716] hover:bg-[#FF8E68]',
    secondaryCta: 'rounded-2xl border-white/25 text-white hover:bg-white/10',
  },
  light: {
    panel: 'trce-page-bg text-[#061716]',
    border: 'border-[#0F766E]/25',
    logo: '',
    activeLink: 'text-[#0F766E]',
    link: 'text-[#061716] hover:text-[#0F766E]',
    indexNum: 'text-[#0F766E]',
    muted: 'text-[#3D5451]',
    primaryCta: 'rounded-2xl bg-[#061716] text-white hover:bg-[#0a2321]',
    secondaryCta:
      'rounded-2xl border-[#0F766E]/30 bg-white/70 text-[#061716] hover:bg-[#E3F3F0]/80',
  },
} as const;

/**
 * Panel navigasi responsif bergaya React Bits StaggeredMenu dengan tirai berlapis GSAP
 * (prelayers), tautan bernomor kapital berurutan, pencarian terpadu, dan aksi akun.
 */
export function SiteHeaderMobileMenu({
  isOpen,
  isDark,
  navItems,
  isAuthenticated,
  roleHome,
  roleLabel,
  onClose,
}: SiteHeaderMobileMenuProps) {
  const pathname = usePathname();
  const { shouldRender, isVisible } = useStaggeredMenu({ isOpen, onClose });

  if (!shouldRender) return null;
  const theme = isDark ? MENU_THEME.dark : MENU_THEME.light;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi utama"
      className="fixed inset-0 z-50 md:hidden pointer-events-auto"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 bg-[#061716]/45 backdrop-blur-xs transition-opacity duration-200 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        aria-hidden="true"
        className="fixed top-0 right-0 bottom-0 w-full sm:max-w-[440px] pointer-events-none overflow-hidden"
      >
        {PRELAYER_CLASSES.map((bgClass, idx) => (
          <div
            key={idx}
            className={`sm-prelayer absolute inset-0 transition-transform duration-300 ease-out ${bgClass} ${
              isVisible ? 'translate-x-0' : 'translate-x-full'
            }`}
            style={{ transitionDelay: `${idx * 45}ms` }}
          />
        ))}
      </div>

      <nav
        aria-label="Navigasi seluler Trce"
        className={`sm-panel relative z-10 ml-auto h-full w-full sm:max-w-[440px] px-6 py-6 flex flex-col justify-between overflow-y-auto overscroll-contain shadow-2xl transition-transform duration-300 ease-out ${
          isVisible ? 'translate-x-0 delay-75' : 'translate-x-full delay-0'
        } ${theme.panel}`}
      >
        <div className="space-y-6">
          <div className={`flex items-center justify-between pb-4 border-b ${theme.border}`}>
            <Link
              href="/"
              className="flex items-center"
              onClick={onClose}
              aria-label="Beranda Trce"
            >
              <Image
                src="/trce-logo-v2.png"
                alt="Logo Trce"
                width={44}
                height={36}
                priority
                unoptimized
                className={`h-9 w-auto object-contain ${theme.logo}`}
              />
            </Link>

            <StaggeredHamburgerButton
              isOpen={true}
              isDark={isDark}
              onClick={onClose}
              ariaLabel="Tutup menu"
            />
          </div>

          <SiteHeaderSearch isDark={isDark} variant="mobile" onNavigate={onClose} />

          <ul className="space-y-3 pt-2">
            {navItems.map((item, idx) => {
              const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <li key={item.href} className="overflow-hidden">
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={onClose}
                    className={`sm-item-inner group flex items-baseline justify-between gap-4 py-1.5 transition-[transform,opacity,color] duration-300 ease-out ${
                      isVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                    } ${isActive ? theme.activeLink : theme.link}`}
                    style={isVisible ? { transitionDelay: `${110 + idx * 35}ms` } : undefined}
                  >
                    <span className="flex items-baseline gap-3">
                      <span className={`font-mono text-xs font-bold ${theme.indexNum}`}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-3xl font-black uppercase tracking-tight leading-none">
                        {item.label}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[transform,opacity] shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={`sm-footer pt-6 mt-8 border-t space-y-3 ${theme.border}`}>
          <p className={`text-[11px] font-mono uppercase tracking-[0.14em] ${theme.muted}`}>
            Akun &amp; Akses Cepat
          </p>

          {isAuthenticated ? (
            <Link
              href={roleHome}
              onClick={onClose}
              className={`inline-flex items-center justify-center w-full min-h-[48px] px-5 text-xs font-extrabold uppercase tracking-widest transition-colors ${theme.primaryCta}`}
            >
              {roleLabel}
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/login"
                onClick={onClose}
                className={`inline-flex items-center justify-center min-h-[48px] px-4 text-xs font-extrabold uppercase tracking-widest border transition-colors ${theme.secondaryCta}`}
              >
                Masuk
              </Link>
              <Link
                href="/register"
                onClick={onClose}
                className={`inline-flex items-center justify-center min-h-[48px] px-4 text-xs font-extrabold uppercase tracking-widest transition-colors ${theme.primaryCta}`}
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}
