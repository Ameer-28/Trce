'use client';

import * as React from 'react';
import Link from 'next/link';
import { BarChart3, Building2, Compass, Recycle, Users } from 'lucide-react';
import type { NavItem } from '@/lib/roles';
import { SidebarTooltip } from './sidebar-collapse-toggle';

function getAdminNavIcon(href: string) {
  if (href.includes('users')) return Users;
  if (href.includes('recycler')) return Recycle;
  if (href.includes('brands')) return BarChart3;
  if (href.includes('explore')) return Compass;
  return Building2;
}

export interface AdminNavListProps {
  navItems: NavItem[];
  currentPath: string;
  isCollapsed?: boolean;
  navId?: string;
  onItemClick?: () => void;
}

export function AdminNavList({
  navItems,
  currentPath,
  isCollapsed = false,
  navId,
  onItemClick,
}: AdminNavListProps) {
  return (
    <nav
      id={navId}
      aria-label="Navigasi admin platform"
      className={isCollapsed ? 'flex flex-col items-center space-y-1.5 w-full' : 'space-y-1'}
    >
      {navItems.map((item) => {
        const isActive = currentPath === item.href || currentPath.startsWith(`${item.href}/`);
        const IconComponent = getAdminNavIcon(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
            title={isCollapsed ? item.label : undefined}
            onClick={onItemClick}
            className={`group relative flex items-center rounded-xl text-sm font-semibold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
              isCollapsed ? 'h-11 w-11 justify-center p-0' : 'gap-3 px-3.5 py-2.5'
            } ${
              isActive
                ? 'bg-[#0F766E] text-white font-bold shadow-xs'
                : 'text-[#3D5451] hover:text-[#061716] hover:bg-[#0F766E]/15'
            }`}
          >
            <IconComponent
              className={`${isCollapsed ? 'h-5 w-5' : 'h-4 w-4'} shrink-0 ${
                isActive ? 'text-[#E3F3F0]' : 'text-[#3D5451]'
              }`}
              aria-hidden="true"
            />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
            {isCollapsed && <SidebarTooltip label={item.label} variant="light" />}
          </Link>
        );
      })}
    </nav>
  );
}
