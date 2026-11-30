'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { canSwitchToAdmin, canSwitchToCollector, NAV_BY_ROLE } from '@/lib/roles';
import { useMe } from '@/lib/use-me';
import { DensityProvider } from './density-context';
import { SkipLink } from './skip-link';
import { ConsumerBottomNav } from './consumer-bottom-nav';
import { ConsumerSidebar } from './consumer-sidebar';
import { ProfileNamePromptModal } from '@/features/profile/components/profile-name-prompt-modal';

export interface ConsumerShellProps {
  children: React.ReactNode;
}

/**
 * ConsumerShell: Shell Dashboard konsumen responsif dengan sidebar kiri pada desktop
 * dan bottom navbar melayang bergaya Liquid Glass pada tampilan mobile.
 */
export function ConsumerShell({ children }: ConsumerShellProps) {
  const pathname = usePathname();
  const currentPath = pathname || '';
  const { user } = useMe();
  const [animateSheetUp, setAnimateSheetUp] = React.useState(false);

  React.useEffect(() => {
    try {
      const flag = sessionStorage.getItem('trce-login-transition');
      if (flag) {
        sessionStorage.removeItem('trce-login-transition');
        if (flag === 'mobile') {
          setAnimateSheetUp(true);
          const timer = window.setTimeout(() => setAnimateSheetUp(false), 450);
          return () => window.clearTimeout(timer);
        }
      }
    } catch {
      // Abaikan saat storage tidak tersedia
    }
  }, []);

  const role = user?.role || 'consumer';
  const navItems = NAV_BY_ROLE.consumer;
  const isCollector = canSwitchToCollector(role);
  const isAdmin = canSwitchToAdmin(role);

  return (
    <DensityProvider value="normal">
      <div className="min-h-screen trce-page-bg flex flex-col md:flex-row text-[#061716] selection:bg-[#0F766E] selection:text-white">
        <SkipLink />

        <ConsumerSidebar
          navItems={navItems}
          currentPath={currentPath}
          isCollector={isCollector}
          isAdmin={isAdmin}
          user={user}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <main
            id="main-content"
            className={`flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 pt-5 pb-28 sm:py-8 md:pb-8 ${
              animateSheetUp ? 'trce-animate-sheet-up' : ''
            }`}
          >
            {children}
          </main>
        </div>

        <ConsumerBottomNav currentPath={currentPath} />

        <ProfileNamePromptModal user={user} profileHref="/wardrobe/profile" />
      </div>
    </DensityProvider>
  );
}
