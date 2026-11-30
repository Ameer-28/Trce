'use client';

import * as React from 'react';
import Image from 'next/image';
import { Boxes, MapPin, QrCode, Recycle, ShieldCheck } from 'lucide-react';
import type { NavItem } from '@/lib/roles';
import type { UserProfile } from '@/lib/use-me';
import { RoleBadge } from '@/components/common/role-badge';
import { SidebarAccountFooter } from './sidebar-account-footer';
import { LiquidGlassExpandableSidebar } from './liquid-glass-sidebar';
import type { GlassNavGroup } from './use-navigation-refraction';
import { useResponsiveAccountTriggerId, useSidebarCollapsed } from './use-sidebar-collapsed';

const COLLECTOR_NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  '/collector': QrCode,
  '/collector/batches': Boxes,
  '/collector/recycler': Recycle,
  '/collector/drop-points': MapPin,
};

const PRIMARY_OPS_HREFS = new Set(['/collector', '/collector/batches']);

export interface CollectorSidebarProps {
  navItems: NavItem[];
  currentPath: string;
  dropPointName: string;
  isAdmin: boolean;
  user?: UserProfile | null;
}

/**
 * Sidebar kiri desktop bergaya Liquid Glass untuk Mode Petugas (Collector),
 * mendukung mode ringkas (icon-rail), pencarian, penanda titik kumpul, dan menu akun.
 */
export function CollectorSidebar({
  navItems,
  currentPath,
  dropPointName,
  isAdmin,
  user,
}: CollectorSidebarProps) {
  const { isCollapsed, handleToggleCollapsed } = useSidebarCollapsed();
  const desktopTriggerId = useResponsiveAccountTriggerId('desktop');

  const toGlassItem = (item: NavItem) => {
    const Icon = COLLECTOR_NAV_ICONS[item.href] || QrCode;
    return {
      id: item.href,
      href: item.href,
      label: item.label,
      icon: <Icon aria-hidden="true" />,
      badge: item.badge,
    };
  };

  const opsItems = navItems
    .filter((item) => PRIMARY_OPS_HREFS.has(item.href) || !COLLECTOR_NAV_ICONS[item.href])
    .map(toGlassItem);
  const networkItems = navItems
    .filter((item) => !PRIMARY_OPS_HREFS.has(item.href) && Boolean(COLLECTOR_NAV_ICONS[item.href]))
    .map(toGlassItem);

  const groups: GlassNavGroup[] = [
    ...(opsItems.length > 0 ? [{ label: 'Operasional Petugas', items: opsItems }] : []),
    ...(networkItems.length > 0 ? [{ label: 'Jaringan & Daur Ulang', items: networkItems }] : []),
    ...(isAdmin
      ? [
          {
            label: 'Akses Platform',
            items: [
              {
                id: '/admin/drop-points',
                href: '/admin/drop-points',
                label: 'Panel Admin',
                icon: <ShieldCheck aria-hidden="true" />,
              },
            ],
          },
        ]
      : []),
  ];

  const activeId =
    navItems.find((item) =>
      item.href === '/collector'
        ? currentPath === '/collector'
        : currentPath === item.href || currentPath.startsWith(`${item.href}/`),
    )?.href ?? (currentPath.startsWith('/recycler') ? '/collector/recycler' : undefined);

  return (
    <LiquidGlassExpandableSidebar
      groups={groups}
      activeId={activeId}
      searchable={false}
      navLabel="Navigasi mode petugas"
      brand="Trce"
      brandDetail="Mode Petugas"
      brandHref="/collector"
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
      expandedBanner={
        <div className="space-y-2 mb-2.5">
          <div className="px-1">
            <RoleBadge role="collector" size="sm" />
          </div>
          <div className="gn-sidebar-pill !mb-0">
            <MapPin aria-hidden="true" />
            <span className="line-clamp-2">{dropPointName}</span>
          </div>
        </div>
      }
      footerSlot={
        user ? (
          <div className="gn-sidebar-footer-menu">
            <SidebarAccountFooter
              user={user}
              profileHref="/collector/profile"
              isProfileActive={currentPath.startsWith('/collector/profile')}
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
