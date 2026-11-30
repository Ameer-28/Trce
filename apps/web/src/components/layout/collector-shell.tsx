'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { canSwitchToAdmin, NAV_BY_ROLE } from '@/lib/roles';
import { useMe } from '@/lib/use-me';
import { RoleBadge } from '@/components/common/role-badge';
import { DensityProvider } from './density-context';
import { SkipLink } from './skip-link';
import { AccountMenu } from './account-menu';
import { MobileNav } from './mobile-nav';
import { CollectorSidebar } from './collector-sidebar';
import { StaggeredHamburgerButton } from './staggered-hamburger-button';
import { useResponsiveAccountTriggerId } from './use-sidebar-collapsed';
import { ProfileNamePromptModal } from '@/features/profile/components/profile-name-prompt-modal';

export interface CollectorShellProps {
  children: React.ReactNode;
}

/**
 * CollectorShell: "Mode Petugas" untuk pengelola titik kumpul di lapangan (F-077).
 * Menggunakan sidebar kiri responsif yang dapat diperkecil pada desktop, target sentuh >= 44-48 px,
 * dan header ringkas tanpa duplikasi tombol aksi.
 */
export function CollectorShell({ children }: CollectorShellProps) {
  const pathname = usePathname();
  const currentPath = pathname || '';
  const { user } = useMe();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const mobileNavTriggerRef = React.useRef<HTMLButtonElement>(null);
  const mobileTriggerId = useResponsiveAccountTriggerId('mobile');

  const role = user?.role || 'collector';
  const navItems = NAV_BY_ROLE.collector;
  const dropPointName = user?.operator_drop_point_name || 'Bank Sampah Induk Berkah Hijau';

  return (
    <DensityProvider value="comfortable">
      <div className="min-h-screen trce-page-bg flex flex-col md:flex-row text-[#061716] text-base selection:bg-[#0F766E] selection:text-white">
        <SkipLink />

        <CollectorSidebar
          navItems={navItems}
          currentPath={currentPath}
          dropPointName={dropPointName}
          isAdmin={canSwitchToAdmin(role)}
          user={user}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="md:hidden trce-glass-header sticky top-0 z-30">
            <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Link
                  href="/collector"
                  aria-label="Panel Petugas Trce"
                  className="flex items-center focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-xl shrink-0"
                >
                  <Image
                    src="/trce-logo-v2.png"
                    alt="Logo Trce"
                    width={48}
                    height={39}
                    className="h-9 w-auto object-contain"
                    priority
                    unoptimized
                  />
                </Link>
                <div className="hidden sm:flex items-center gap-2 min-w-0">
                  <RoleBadge role="collector" size="sm" />
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D5451] truncate">
                    <MapPin className="h-3.5 w-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
                    <span className="truncate">{dropPointName}</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {user && (
                  <AccountMenu user={user} currentArea="collector" triggerId={mobileTriggerId} />
                )}

                <StaggeredHamburgerButton
                  buttonRef={mobileNavTriggerRef}
                  isOpen={mobileNavOpen}
                  onClick={() => setMobileNavOpen((prev) => !prev)}
                  ariaLabel="Buka menu navigasi petugas"
                  className="min-h-[48px] trce-glass rounded-xl px-3"
                />
              </div>
            </div>
          </header>

          <main
            id="main-content"
            className="flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 py-6 sm:py-8"
          >
            {children}
          </main>
        </div>

        <MobileNav
          items={navItems}
          role={role}
          isOpen={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          triggerRef={mobileNavTriggerRef}
          dropPointName={dropPointName}
        />

        <ProfileNamePromptModal user={user} profileHref="/collector/profile" />
      </div>
    </DensityProvider>
  );
}
