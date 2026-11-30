'use client';

import * as React from 'react';
import Image from 'next/image';
import { Compass, HardHat, MapPin, RefreshCw, ShieldCheck, Shirt, Tag } from 'lucide-react';
import type { NavItem } from '@/lib/roles';
import type { UserProfile } from '@/lib/use-me';
import { SidebarAccountFooter } from './sidebar-account-footer';
import { LiquidGlassExpandableSidebar } from './liquid-glass-sidebar';
import type { GlassNavGroup } from './use-navigation-refraction';
import { useResponsiveAccountTriggerId, useSidebarCollapsed } from './use-sidebar-collapsed';

const CONSUMER_NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  '/wardrobe': Shirt,
  '/wardrobe/listings': Tag,
  '/wardrobe/requests': RefreshCw,
  '/wardrobe/explore': Compass,
  '/wardrobe/drop-points': MapPin,
};

const PRIMARY_WARDROBE_HREFS = new Set(['/wardrobe', '/wardrobe/listings', '/wardrobe/requests']);

export interface ConsumerSidebarProps {
  navItems: NavItem[];
  currentPath: string;
  isCollector: boolean;
  isAdmin: boolean;
  user?: UserProfile | null;
}

/**
 * Sidebar kiri desktop bergaya Liquid Glass untuk Dashboard Konsumen,
 * mendukung mode ringkas (icon-rail), pencarian halaman, dan menu akun di footer.
 */
export function ConsumerSidebar({
  navItems,
  currentPath,
  isCollector,
  isAdmin,
  user,
}: ConsumerSidebarProps) {
  const { isCollapsed, handleToggleCollapsed } = useSidebarCollapsed();
  const desktopTriggerId = useResponsiveAccountTriggerId('desktop');

  const toGlassItem = (item: NavItem) => {
    const Icon = CONSUMER_NAV_ICONS[item.href] || Shirt;
    return {
      id: item.href,
      href: item.href,
      label: item.label,
      icon: <Icon aria-hidden="true" />,
      badge: item.badge,
    };
  };

  const wardrobeItems = navItems
    .filter((item) => PRIMARY_WARDROBE_HREFS.has(item.href) || !CONSUMER_NAV_ICONS[item.href])
    .map(toGlassItem);
  const discoveryItems = navItems
    .filter(
      (item) => !PRIMARY_WARDROBE_HREFS.has(item.href) && Boolean(CONSUMER_NAV_ICONS[item.href]),
    )
    .map(toGlassItem);

  const roleSwitchItems = [
    ...(isCollector
      ? [
          {
            id: '/collector',
            href: '/collector',
            label: 'Mode Petugas',
            icon: <HardHat aria-hidden="true" />,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: '/admin/drop-points',
            href: '/admin/drop-points',
            label: 'Panel Admin',
            icon: <ShieldCheck aria-hidden="true" />,
          },
        ]
      : []),
  ];

  const groups: GlassNavGroup[] = [
    ...(wardrobeItems.length > 0 ? [{ label: 'Lemari & Bursa', items: wardrobeItems }] : []),
    ...(discoveryItems.length > 0 ? [{ label: 'Jelajah & Lokasi', items: discoveryItems }] : []),
    ...(roleSwitchItems.length > 0 ? [{ label: 'Akses Mode', items: roleSwitchItems }] : []),
  ];

  const activeId =
    navItems.find((item) =>
      item.href === '/wardrobe'
        ? currentPath === '/wardrobe' ||
          currentPath.startsWith('/wardrobe/new') ||
          currentPath.startsWith('/wardrobe/g/') ||
          currentPath.endsWith('/end-of-life')
        : currentPath === item.href || currentPath.startsWith(`${item.href}/`),
    )?.href ?? (currentPath.startsWith('/explore') ? '/wardrobe/explore' : undefined);

  return (
    <LiquidGlassExpandableSidebar
      groups={groups}
      activeId={activeId}
      searchable={false}
      navLabel="Navigasi utama konsumen"
      brand="Trce"
      brandDetail="Lemari Sirkular"
      brandHref="/wardrobe"
      brandIcon={
        <Image
          src="/trce-logo-v2.png"
          alt="Logo Trce"
          width={24}
          height={24}
          priority
          unoptimized
        />
      }
      footerSlot={
        user ? (
          <div className="gn-sidebar-footer-menu">
            <SidebarAccountFooter
              user={user}
              profileHref="/wardrobe/profile"
              isProfileActive={currentPath.startsWith('/wardrobe/profile')}
              compact={isCollapsed}
              triggerId={desktopTriggerId}
            />
          </div>
        ) : undefined
      }
      expanded={!isCollapsed}
      onExpandedChange={() => handleToggleCollapsed()}
    />
  );
}
