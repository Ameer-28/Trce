'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface NavItem {
  href: string;
  label: string;
}

export interface SiteHeaderNavProps {
  isDark: boolean;
  navItems: NavItem[];
}

/**
 * Navigasi desktop ala editorial Adidas: huruf tebal kapital dengan garis bawah tegas saat hover/aktif.
 */
export function SiteHeaderNav({ isDark, navItems }: SiteHeaderNavProps) {
  const pathname = usePathname();

  return (
    <nav
      className="hidden md:flex items-center space-x-6 lg:space-x-8 h-full"
      aria-label="Navigasi Utama"
    >
      {navItems.map((item) => {
        const isActive =
          pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
        const baseColor = isDark
          ? isActive
            ? 'text-[#FF7A4D] border-[#FF7A4D]'
            : 'text-white/80 hover:text-[#FF7A4D] border-transparent hover:border-[#FF7A4D]/60'
          : isActive
            ? 'text-[#061716] border-[#0F766E]'
            : 'text-[#3D5451] hover:text-[#061716] border-transparent hover:border-[#0F766E]';

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center h-full px-0.5 text-[13px] lg:text-sm font-extrabold tracking-[0.08em] uppercase border-b-2 transition-colors whitespace-nowrap focus:outline-hidden focus-visible:ring-2 ${
              isDark ? 'focus-visible:ring-[#FF7A4D]' : 'focus-visible:ring-[#0F766E]'
            } ${baseColor}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
