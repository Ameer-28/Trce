'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSession } from '@/lib/use-session';
import { useMe } from '@/lib/use-me';
import { ROLE_HOME, getPublicNavItems, getRolePortalLabel } from '@/lib/roles';

/**
 * Tautan navigasi footer landing page yang menyesuaikan menu sesuai hak akses peran aktif.
 */
export function LandingFooterLinks() {
  const { session, isLoading: isSessionLoading } = useSession();
  const { user, isLoading: isUserLoading } = useMe();

  const isAuthLoading = isSessionLoading || (Boolean(session) && isUserLoading);
  const isAuthenticated = Boolean(session && user);
  const navItems = getPublicNavItems(isAuthenticated ? user?.role : null);

  return (
    <div className="flex flex-wrap items-center gap-6 text-xs font-bold tracking-wider uppercase text-[#FAF6EF]/85">
      {navItems.map((item) => (
        <Link key={item.href} href={item.href} className="hover:text-[#FF7A4D] transition-colors">
          {item.label}
        </Link>
      ))}
      {!isAuthLoading &&
        (isAuthenticated && user ? (
          <Link href={ROLE_HOME[user.role]} className="hover:text-[#FF7A4D] transition-colors">
            {getRolePortalLabel(user.role)}
          </Link>
        ) : (
          <>
            <Link href="/login" className="hover:text-[#FF7A4D] transition-colors">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-[#FF7A4D] transition-colors">
              Daftar
            </Link>
          </>
        ))}
    </div>
  );
}
