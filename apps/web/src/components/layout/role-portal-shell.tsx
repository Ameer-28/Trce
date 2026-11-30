'use client';

import * as React from 'react';
import { useSession } from '@/lib/use-session';
import { useMe } from '@/lib/use-me';
import { SiteHeader } from '@/components/layout/site-header';
import { ConsumerShell } from '@/components/layout/consumer-shell';
import { CollectorShell } from '@/components/layout/collector-shell';
import { AdminShell } from '@/components/layout/admin-shell';
import { RoleGuardSkeleton } from '@/components/layout/role-guard';

export interface RolePortalShellProps {
  children: React.ReactNode;
  variant?: 'dark' | 'light';
  showSearch?: boolean;
  publicMainClassName?: string;
  publicRootClassName?: string;
}

/**
 * Pembungkus tampilan sadar peran untuk rute bersama:
 * - Pengguna yang sudah login tetap menggunakan navbar & shell perannya masing-masing
 *   (tidak dikembalikan ke navbar landing page).
 * - Pengunjung tamu menggunakan SiteHeader publik.
 */
export function RolePortalShell({
  children,
  variant = 'light',
  showSearch = true,
  publicMainClassName = 'flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-12 pt-6 lg:pt-8 space-y-6',
  publicRootClassName = 'min-h-screen flex flex-col trce-page-bg text-[#061716] pb-20 selection:bg-[#0F766E] selection:text-white',
}: RolePortalShellProps) {
  const { session } = useSession();
  const { user, isLoading: isUserLoading } = useMe();

  if (Boolean(session) && isUserLoading) {
    return <RoleGuardSkeleton />;
  }

  if (user) {
    if (user.role === 'admin') {
      return <AdminShell>{children}</AdminShell>;
    }
    if (user.role === 'collector') {
      return <CollectorShell>{children}</CollectorShell>;
    }
    return <ConsumerShell>{children}</ConsumerShell>;
  }

  return (
    <div className={publicRootClassName}>
      <SiteHeader variant={variant} showSearch={showSearch} />
      <main id="main-content" className={publicMainClassName}>
        {children}
      </main>
    </div>
  );
}
