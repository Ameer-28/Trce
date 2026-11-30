'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_BY_ROLE } from '@/lib/roles';
import { useMe } from '@/lib/use-me';
import { RoleBadge } from '@/components/common/role-badge';
import { DensityProvider } from './density-context';
import { SkipLink } from './skip-link';
import { AccountMenu } from './account-menu';
import { AdminMobileDrawer } from './admin-mobile-drawer';
import { AdminNavList } from './admin-nav-list';
import { AdminSidebar } from './admin-sidebar';
import { StaggeredHamburgerButton } from './staggered-hamburger-button';
import { useResponsiveAccountTriggerId } from './use-sidebar-collapsed';
import { ProfileNamePromptModal } from '@/features/profile/components/profile-name-prompt-modal';

export interface AdminShellProps {
  children: React.ReactNode;
}

/**
 * AdminShell: Shell tata letak administrator platform Trce (F-078).
 * Menghadirkan sidebar kiri desktop yang dapat diperkecil, drawer mobile dengan focus trap & Esc close,
 * navigasi master data, dan tampilan padat berbasis tabel (compact density).
 */
export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();
  const currentPath = pathname || '';
  const { user } = useMe();
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const drawerTriggerRef = React.useRef<HTMLButtonElement>(null);
  const mobileTriggerId = useResponsiveAccountTriggerId('mobile');

  const navItems = NAV_BY_ROLE.admin;

  const handleCloseDrawer = () => {
    setMobileDrawerOpen(false);
    drawerTriggerRef.current?.focus();
  };

  return (
    <DensityProvider value="compact">
      <div className="min-h-screen trce-page-bg flex flex-col md:flex-row text-[#061716]">
        <SkipLink />

        {/* Header Mobile Only */}
        <header className="md:hidden trce-glass-header px-4 h-16 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <StaggeredHamburgerButton
              buttonRef={drawerTriggerRef}
              isOpen={mobileDrawerOpen}
              onClick={() => setMobileDrawerOpen((prev) => !prev)}
              ariaLabel="Buka menu navigasi admin"
            />
            <Link href="/admin/drop-points" className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-xl bg-[#061716] flex items-center justify-center text-[#FF7A4D] font-extrabold text-sm">
                T
              </div>
              <span className="font-extrabold text-[#061716] tracking-tight">Admin Trce</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <RoleBadge role="admin" size="sm" />
            {user && <AccountMenu user={user} currentArea="admin" triggerId={mobileTriggerId} />}
          </div>
        </header>

        <AdminSidebar navItems={navItems} currentPath={currentPath} user={user} />

        {/* Mobile Drawer Component */}
        <AdminMobileDrawer
          isOpen={mobileDrawerOpen}
          onClose={handleCloseDrawer}
          renderNavLinks={(onItemClick) => (
            <AdminNavList navItems={navItems} currentPath={currentPath} onItemClick={onItemClick} />
          )}
        />

        {/* Area Tabel Konten Utama (Dense & Scrollable) */}
        <main
          id="main-content"
          className="flex-1 min-w-0 max-w-full overflow-x-auto p-4 sm:p-6 lg:p-8"
        >
          {children}
        </main>

        <ProfileNamePromptModal user={user} profileHref="/admin/profile" />
      </div>
    </DensityProvider>
  );
}
