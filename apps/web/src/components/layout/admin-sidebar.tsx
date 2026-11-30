'use client';

import * as React from 'react';
import { Building2, Compass, MapPin, Recycle, Shirt, Users } from 'lucide-react';
import type { NavItem } from '@/lib/roles';
import type { UserProfile } from '@/lib/use-me';
import { RoleBadge } from '@/components/common/role-badge';
import { SidebarAccountFooter } from './sidebar-account-footer';
import { LiquidGlassExpandableSidebar } from './liquid-glass-sidebar';
import type { GlassNavGroup } from './use-navigation-refraction';
import { useResponsiveAccountTriggerId, useSidebarCollapsed } from './use-sidebar-collapsed';

const ADMIN_NAV_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  '/admin/drop-points': MapPin,
  '/admin/users': Users,
  '/admin/recycler': Recycle,
  '/admin/brands': Building2,
  '/admin/explore': Compass,
};

export interface AdminSidebarProps {
  navItems: NavItem[];
  currentPath: string;
  user?: UserProfile | null;
}

/**
 * Sidebar desktop administrator bergaya Liquid Glass dengan mode ringkas (icon-rail).
 */
export function AdminSidebar({ navItems, currentPath, user }: AdminSidebarProps) {
  const { isCollapsed, handleToggleCollapsed } = useSidebarCollapsed();
  const desktopTriggerId = useResponsiveAccountTriggerId('desktop');

  const groups: GlassNavGroup[] = [
    {
      label: 'Manajemen Sistem',
      items: navItems.map((item) => {
        const Icon = ADMIN_NAV_ICONS[item.href] || MapPin;
        return {
          id: item.href,
          href: item.href,
          label: item.label,
          icon: <Icon aria-hidden="true" />,
          badge: item.badge,
        };
      }),
    },
    {
      label: 'Akses Platform',
      items: [
        {
          id: '/wardrobe',
          href: '/wardrobe',
          label: 'Buka Mode Konsumen',
          icon: <Shirt aria-hidden="true" />,
        },
      ],
    },
  ];

  const activeId =
    navItems.find((item) =>
      item.href === '/admin/drop-points'
        ? currentPath === '/admin' || currentPath.startsWith('/admin/drop-points')
        : currentPath.startsWith(item.href),
    )?.href ?? (currentPath.startsWith('/brands') ? '/admin/brands' : undefined);

  return (
    <LiquidGlassExpandableSidebar
      groups={groups}
      activeId={activeId}
      navLabel="Navigasi admin platform"
      brand="Trce"
      brandDetail="Administrator"
      brandHref="/admin/drop-points"
      brandIcon={<span className="text-sm font-extrabold text-[#0F766E]">T</span>}
      expandedBanner={
        <div className="mb-2.5 px-1">
          <RoleBadge role="admin" size="md" />
        </div>
      }
      footerSlot={
        user ? (
          <div className="gn-sidebar-footer-menu">
            <SidebarAccountFooter
              user={user}
              profileHref="/admin/profile"
              isProfileActive={currentPath.startsWith('/admin/profile')}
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
